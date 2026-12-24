import { test, expect, type APIResponse } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { injectSession } from './helpers/auth';
import { ensureTestUser } from './helpers/test-accounts';
import { CURRENT_SEASON } from '../lib/h2h';

// No queue, rated games, study answers, or live player accounts.
test.use({ trace: 'off' });
test('office preview persists case progress, pairs two players and resumes Deadlock', async ({ browser, request, baseURL }) => {
  test.setTimeout(150_000);
  test.skip(process.env.OFFICE_DEV_VALIDATION !== 'true', 'Preview workflow only');
  expect(new URL(baseURL!).hostname).toMatch(/^phish-or-[a-z0-9-]+-scott-altiparmaks-projects\.vercel\.app$/);
  const office = await request.head('/office/index.html');
  test.skip(office.status() === 404, 'Classic build');
  expect(office.ok()).toBe(true);
  const url = process.env.TEST_SUPABASE_URL!;
  const db = createClient(url, process.env.TEST_SUPABASE_SERVICE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const contexts = new Set<import('@playwright/test').BrowserContext>();
  async function session(email: string) {
    const user = await ensureTestUser(email);
    const ctx = await browser.newContext({ baseURL, extraHTTPHeaders: {
      'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET!,
    } });
    contexts.add(ctx);
    await injectSession(await ctx.newPage(), url, user.accessToken, user.refreshToken);
    return { api: ctx.request, owner: user.id };
  }
  async function player() {
    const key = randomUUID().slice(0, 8);
    const email = 'test-office-' + key + '@phish-or-not.dev';
    const login = await session(email);
    const { data, error } = await db.from('players').upsert({
      auth_id: login.owner, display_name: 'QA_' + key, background: 'technical', research_graduated: true,
    }, { onConflict: 'auth_id' }).select('id').single();
    expect(error).toBeNull();
    return { ...login, email, id: data!.id };
  }
  async function read(response: APIResponse) {
    expect(response.status(), new URL(response.url()).pathname).toBe(200);
    return response.json();
  }
  try {
    const a = await player();
    const b = await player();
    const casePath = '/api/player/mystery';
    const headers = { 'x-office-owner': a.owner, 'content-type': 'application/json' };
    const save = (flags: number, reset = false) => a.api.post(casePath, { headers, data: {run:'initial', flags, reset} });
    expect((await read(await save(1))).flags).toBe(1);
    const second = await session(a.email);
    expect((await read(await second.api.get(casePath,{headers}))).flags).toBe(1);
    expect((await read(await save(128,true))).flags).toBe(128);
    expect((await second.api.post(casePath,{headers,data:{run:'initial',flags:3,reset:false}})).status()).toBe(409);
    expect((await read(await b.api.get(casePath,{headers:{'x-office-owner':b.owner}}))).flags).toBe(0);

    const ids = [a.id,b.id].sort();
    const {data: match,error} = await db.from('h2h_matches').insert({
      season:CURRENT_SEASON, player1_id:ids[0], player2_id:ids[1], status:'active',
      is_ghost_match:false, is_rated:false, card_ids:[], started_at:new Date().toISOString(),
    }).select('id').single();
    expect(error).toBeNull();
    const path = '/api/h2h/match/'+match!.id;
    const ready = async (user: typeof a) => read(await user.api.patch(path,{data:{action:'ready'}}));
    try {
      expect((await ready(a)).opponentReady).toBe(false);
      expect((await ready(b)).opponentReady).toBe(true);
      expect((await ready(a)).opponentReady).toBe(true);
    } finally {
      await read(await a.api.patch(path,{data:{action:'cancel'}}));
    }

    const start = await read(await a.api.post('/api/roguelike/start'));
    const run = '/api/roguelike/'+start.runId;
    expect(start.cards).toHaveLength(5);
    const {data: cards,error: cardError} = await db.from('cards_generated').select('card_id,is_phishing')
      .in('pool',['roguelike','freeplay','expert']).in('card_id',start.cards.slice(0,4).map((c:{id:string})=>c.id));
    expect(cardError).toBeNull();
    for(let i=0;i<5;i++){
      const card = start.cards[i];
      const phishing = i===4 ? card.body.includes('Reply with your door PIN') : cards?.find(c=>c.card_id===card.id)?.is_phishing;
      expect(typeof phishing).toBe('boolean');
      const answer = await read(await a.api.post(run+'/answer',{data:{
        cardIndex:i,userAnswer:phishing?'phishing':'legit',timeFromRenderMs:2500,
      }}));
      expect(answer.correct).toBe(true);
      if(i===4)expect(answer.floorCleared).toBe(true);
    }
    await read(await a.api.post(run+'/pause'));
    const resumed = await read(await second.api.post(run+'/resume'));
    expect(resumed.runId).toBe(start.runId);
    expect(resumed.currentFloor).toBe(0);
    await read(await second.api.post(run+'/pause'));
    await read(await second.api.delete(run));
  } finally {
    await Promise.all([...contexts].map(ctx=>ctx.close()));
  }
});
