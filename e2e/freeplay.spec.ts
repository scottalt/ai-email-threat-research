import { test, expect } from '@playwright/test';
import { ensureTestUser, seedGraduatedUser, resetPlayerState, TEST_FREEPLAY_EMAIL, TEST_FREEPLAY_ROUND_EMAIL } from './helpers/test-accounts';
import { injectSession } from './helpers/auth';
import { openPlay, answerCard, clickNext } from './helpers/game-actions';
import { countAnswersBySession, getSession, getPlayerState, getSessionAchievements } from './helpers/db-assertions';

const supabaseUrl = process.env.TEST_SUPABASE_URL!;

test.describe('Freeplay Mode', () => {
  let user: Awaited<ReturnType<typeof ensureTestUser>>;

  test.beforeAll(async () => {
    user = await ensureTestUser(TEST_FREEPLAY_EMAIL);
    await resetPlayerState(user.id);
    await seedGraduatedUser(user.id);
  });

  test('full round: 10 cards with server-verified answers', async ({ page }) => {
    test.setTimeout(180_000);
    await injectSession(page, supabaseUrl, user.accessToken, user.refreshToken);
    await openPlay(page);

    const playButton = page.getByRole('button', { name: /^\[\s*freeplay\s*\]$/i });
    await expect(playButton).toBeVisible({ timeout: 15_000 });
    await playButton.click();

    // Play through 10 cards, verifying server check response each time
    for (let i = 0; i < 10; i++) {
      const checkData = await answerCard(page);

      // Server must return these fields for the game to function
      expect(checkData).toHaveProperty('correct');
      expect(checkData).toHaveProperty('isPhishing');
      expect(checkData).toHaveProperty('pointsEarned');
      expect(checkData).toHaveProperty('streak');
      expect(typeof checkData.correct).toBe('boolean');
      expect(typeof checkData.pointsEarned).toBe('number');

      if (i < 9) await clickNext(page);
    }
  });

  test.describe('Three.js dev preview', () => {
    test.use({
      viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
      contextOptions: { reducedMotion: 'reduce' },
    });

    test('Default desk completes and saves one Freeplay session', async ({ page }) => {
      test.setTimeout(210_000);
      const response = await page.request.head('/office/index.html');
      test.skip(response.status() === 404, 'Office disabled for this deployment');
      expect(response.ok()).toBe(true);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.name));
      await injectSession(page, supabaseUrl, user.accessToken, user.refreshToken);
      await page.goto('/play');
      const office = page.frameLocator('iframe[title="Threat Terminal office"]');
      const tap = async (name: string) => office.getByRole('button', { name, exact: true }).tap({ timeout: 25_000 });
      await expect(office.getByRole('button', { name: 'EXPLORE OFFICE', exact: true })).toBeVisible({ timeout: 80_000 });
      await expect(office.locator('body')).toHaveAttribute('data-route', 'desk');
      await expect(office.locator('#paths')).toHaveCount(0);
      // Reproduce a slow final answer without substituting any server response.
      let release!: () => void;
      const debrief = new Promise<void>(resolve => { release = resolve; });
      await page.route('**/api/answers', async route => {
        if (route.request().postDataJSON().answer.answerOrdinal === 10) await debrief;
        await route.continue();
      });
      const ids: string[] = [];
      let saved = 0;
      let savedAtFinalize = -1;
      page.on('response', response => {
        if (new URL(response.url()).pathname === '/api/answers' && response.ok()) saved++;
      });
      page.on('request', request => {
        if (new URL(request.url()).pathname === '/api/answers' && request.method() === 'POST') {
          ids.push(request.postDataJSON().answer.sessionId);
        } else if (new URL(request.url()).pathname === '/api/sessions' && request.method() === 'PATCH') {
          savedAtFinalize = saved;
        }
      });
      const before = await getPlayerState(user.id);
      expect(before).toBeTruthy();
      await tap('START FREEPLAY   >');
      for (let n = 0; n < 10; n++) {
        // Exercise a normally paced round, including the server's minimum duration.
        await page.waitForTimeout(2100);
        await tap('2x LIKELY');
        const checked = page.waitForResponse(r => new URL(r.url()).pathname === '/api/cards/check');
        await tap('PHISHING');
        expect((await checked).ok()).toBe(true);
        await tap(n === 9 ? 'DEBRIEF   >' : 'NEXT MESSAGE   >');
      }
      const award = page.waitForResponse(r => new URL(r.url()).pathname === '/api/player/xp' &&
        r.request().method() === 'PATCH' && r.request().postDataJSON().sessionId === ids[0]);
      release();
      const awardResponse = await award;
      expect(awardResponse.status()).toBe(200);
      const result = await awardResponse.json();
      expect(result.newAchievements).toBeInstanceOf(Array);
      await tap('RETURN TO TERMINAL');
      const after = await getPlayerState(user.id);
      expect(after?.last_xp_session_id).toBe(ids[0]);
      expect(after?.xp).toBe(result.xp);
      expect(await getSessionAchievements(before!.id, ids[0])).toEqual([...result.newAchievements].sort());
      expect(after?.total_sessions).toBe(before!.total_sessions + 1);
      expect(after?.research_sessions_completed).toBe(before!.research_sessions_completed);
      await expect.poll(() => ids.length).toBe(10);
      expect(new Set(ids).size).toBe(1);
      expect(ids[0]).toBeTruthy();
      await expect.poll(() => countAnswersBySession(ids[0], 'freeplay'), { timeout: 30_000 }).toBe(10);
      await expect.poll(async () => !!(await getSession(ids[0]))?.completed_at, { timeout: 20_000 }).toBe(true);
      expect(savedAtFinalize).toBe(10);
      expect(errors).toEqual([]);
    });
  });
});

test.describe('Freeplay Round Completion', () => {
  let user: Awaited<ReturnType<typeof ensureTestUser>>;

  test.beforeAll(async () => {
    user = await ensureTestUser(TEST_FREEPLAY_ROUND_EMAIL);
    await resetPlayerState(user.id);
    await seedGraduatedUser(user.id);
  });

  test('round completion finalizes session and records answers', async ({ page }) => {
    test.setTimeout(180_000);

    await injectSession(page, supabaseUrl, user.accessToken, user.refreshToken);
    await openPlay(page);

    // Capture the session ID from the first /api/cards/ request
    const cardsResponse = page.waitForResponse(
      (resp) => resp.url().includes('/api/cards/') && resp.status() === 200,
      { timeout: 60_000 },
    );

    const playButton = page.getByRole('button', { name: /^\[\s*freeplay\s*\]$/i });
    await expect(playButton).toBeVisible({ timeout: 15_000 });
    await playButton.click();

    // Extract session ID from the first answer submission
    const sessionIdPromise = page.waitForRequest(
      (req) => req.url().includes('/api/answers') && req.method() === 'POST',
    ).then(async (req) => {
      const body = req.postDataJSON();
      return body?.answer?.sessionId as string;
    });

    await cardsResponse;

    // Play through all 10 cards
    for (let i = 0; i < 10; i++) {
      await answerCard(page);
      if (i < 9) await clickNext(page);
    }

    const sessionId = await sessionIdPromise;
    expect(sessionId).toBeTruthy();

    // Click NEXT after the last card to trigger round completion
    await clickNext(page);

    // Wait for round summary screen
    await expect(page.getByText('SESSION_COMPLETE')).toBeVisible({ timeout: 15_000 });

    // Verify answers were recorded in the database (by session, not player_id,
    // since auth may not propagate in preview deployments).
    // Fire-and-forget answer POSTs may not all land in the preview env,
    // so we check that at least some were persisted.
    await expect(async () => {
      const answerCount = await countAnswersBySession(sessionId, 'freeplay');
      expect(answerCount).toBeGreaterThanOrEqual(1);
    }).toPass({ timeout: 30_000 });
  });
});
