import { expect, type Page } from '@playwright/test';

export async function openPlay(page: Page): Promise<void> {
  // SIGINT types each line before showing its advance button.
  const advance = page.locator('.sigint-box').getByRole('button');
  // Consecutive briefings can reuse the same button without hiding it.
  await page.addLocatorHandler(advance, () => advance.click(), { noWaitAfter: true });
  await page.goto('/play?room=0');
}

/**
 * Answer one game card: confidence → answer → wait for server check.
 * Returns the parsed /api/cards/check response for assertions.
 */
export async function answerCard(
  page: Page,
  answer: 'phishing' | 'legit' = 'phishing',
): Promise<{ correct: boolean; isPhishing: boolean; pointsEarned: number; streak: number; explanation: string }> {
  // Step 1: Select confidence (must happen before answer buttons appear)
  const confidenceButton = page.getByRole('button', { name: /certain|likely|guessing/i }).first();
  await expect(confidenceButton).toBeVisible({ timeout: 30_000 });
  await confidenceButton.click();

  // Step 2: Click answer
  const answerButton = page.getByRole('button', { name: new RegExp(answer, 'i') });
  await expect(answerButton).toBeVisible({ timeout: 5_000 });

  const checkResponse = page.waitForResponse(
    (resp) => resp.url().includes('/api/cards/check'),
    { timeout: 30_000 },
  );
  await answerButton.click();

  const resp = await checkResponse;
  return resp.json();
}

/**
 * Click the NEXT / VIEW RESULTS button to advance.
 * Uses force:true to bypass CSS animation stability checks.
 */
export async function clickNext(page: Page): Promise<void> {
  const nextButton = page.getByRole('button', { name: /next|view results/i });
  await expect(nextButton).toBeVisible({ timeout: 10_000 });
  await nextButton.click({ force: true });
}

/**
 * Complete the research intro + tutorial flow for a first-time user.
 * Handles: intro screen → tutorial mini-game → ready for real cards.
 */
export async function completeResearchOnboarding(page: Page): Promise<void> {
  const begin = page.getByRole('button', { name: /begin research/i });
  const confidence = page.getByRole('button', { name: /certain|likely|guessing/i }).first();
  // Returning players can go straight to the first card.
  await expect(begin.or(confidence)).toBeVisible({ timeout: 15_000 });
  if (!await begin.isVisible()) return;

  await begin.click();
  const training = page.getByText('TRAINING_SIMULATION');
  await expect(training.or(confidence).first()).toBeVisible({ timeout: 15_000 });
  if (!await training.isVisible()) return;

  await confidence.click();
  await page.getByRole('button', { name: /phishing/i }).click();
  await page.getByRole('button', { name: /got it.*start research/i }).click();
  await expect(training).toBeHidden();
}
