import { test, expect } from '@playwright/test';
import {
  ensureTestUser,
  seedGraduatedUser,
  resetPlayerState,
  TEST_GRADUATED_EMAIL,
} from './helpers/test-accounts';
import { countAnswersBySession, getSession } from './helpers/db-assertions';
import { injectSession } from './helpers/auth';
import { openPlay, answerCard, clickNext } from './helpers/game-actions';

const supabaseUrl = process.env.TEST_SUPABASE_URL!;

test.describe('Graduated User Modes & Pages', () => {
  let graduatedUser: Awaited<ReturnType<typeof ensureTestUser>>;

  test.beforeAll(async () => {
    graduatedUser = await ensureTestUser(TEST_GRADUATED_EMAIL);
    await resetPlayerState(graduatedUser.id);
    await seedGraduatedUser(graduatedUser.id);
  });

  test('daily challenge: complete a full round', async ({ page }) => {
    await injectSession(page, supabaseUrl, graduatedUser.accessToken, graduatedUser.refreshToken);
    await openPlay(page);

    const dailyButton = page.getByRole('button', { name: /^\[\s*daily\s*\]/i });
    await expect(dailyButton).toBeVisible({ timeout: 15_000 });

    const cardsResponse = page.waitForResponse(
      (resp) => resp.url().includes('/api/cards/daily'),
      { timeout: 30_000 },
    );
    await dailyButton.click();
    test.setTimeout(150_000);
    const deal = await cardsResponse;
    const sessionId = new URL(deal.url()).searchParams.get('sessionId')!;
    expect(sessionId).toBeTruthy();
    const deck = await deal.json();
    expect(deck).toHaveLength(10);
    for (let i = 0; i < deck.length; i++) {
      await page.waitForTimeout(2300);
      const checkData = await answerCard(page);
      expect(typeof checkData.correct).toBe('boolean');
      expect(typeof checkData.isPhishing).toBe('boolean');
      await clickNext(page);
    }
    await expect(page.getByText('DAILY_COMPLETE')).toBeVisible();
    await expect.poll(() => countAnswersBySession(sessionId, 'daily'), { timeout: 20000 }).toBe(10);
    await expect.poll(async () => (await getSession(sessionId))?.completed_at, { timeout: 20000 }).toBeTruthy();
    const board = await page.request.get('/api/leaderboard', {
      params: { date: new Date().toISOString().slice(0, 10) },
    });
    expect(board.status()).toBe(200);
    const scores = await board.json();
    expect(Array.isArray(scores)).toBe(true);
    expect(scores.every((entry: {score:number}) => Number.isFinite(entry.score))).toBe(true);
  });

  test('expert mode: verify every dealt card', async ({ page }) => {
    await injectSession(page, supabaseUrl, graduatedUser.accessToken, graduatedUser.refreshToken);
    // Expert no longer has a menu button. Exercise the authenticated deal and check directly.
    const sessionId = crypto.randomUUID();
    const deal = await page.request.get('/api/cards/expert', { params: { sessionId } });
    expect(deal.ok()).toBe(true);
    expect(await deal.json()).toHaveLength(10);

    test.setTimeout(100_000);
    for (let cardIndex = 0; cardIndex < 10; cardIndex++) {
      await page.waitForTimeout(2300);
      const check = await page.request.post('/api/cards/check', {
        data: { sessionId, cardIndex, userAnswer: 'phishing', confidence: 'certain' },
      });
      expect(check.status()).toBe(200);
      const checkData = await check.json();
      expect(typeof checkData.correct).toBe('boolean');
      expect(typeof checkData.isPhishing).toBe('boolean');
    }
  });

  test('stats page loads without crashing', async ({ page }) => {
    await injectSession(page, supabaseUrl, graduatedUser.accessToken, graduatedUser.refreshToken);
    await page.goto('/stats');
    // Stats page renders one of: full stats, locked state, or loading
    await expect(
      page.getByText(/accuracy|operator_stats|stats_locked|not_authenticated|loading/i).first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('intel page loads with data', async ({ page }) => {
    await injectSession(page, supabaseUrl, graduatedUser.accessToken, graduatedUser.refreshToken);
    await page.goto('/intel/player');
    await expect(page.getByText(/bypass|technique|analysis/i).first()).toBeVisible({ timeout: 15_000 });
  });

  test('profile page loads', async ({ page }) => {
    await injectSession(page, supabaseUrl, graduatedUser.accessToken, graduatedUser.refreshToken);
    await page.goto('/profile');
    await expect(page.getByText(/callsign|operator|profile/i).first()).toBeVisible({ timeout: 15_000 });
  });
});
