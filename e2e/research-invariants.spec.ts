import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Hold the complete server protocol fixed, including auth, caps, order, timer
// fallback, column mappings and finalization. Normalize Windows line endings.
const protocol = {
  'app/api/cards/research/route.ts': '380bdfc89e25b94d1396dd8a62511cde28565416dc1baf0f67b34a0a5ae85c89',
  'lib/card-utils.ts': '217a710355c36e0e2a58f5dfb9653e1a82059f108314f2f03c743250a8cdf1ad',
  'app/api/cards/check/route.ts': '3928ad52d5dfa01e940e63daec3156e80cc8f19ac2ff6508706f246251f3734a',
  'app/api/answers/route.ts': 'b31b45c385b2ab7ab90f10f1212a679d8e8566adfb1923f55f4458b97fff06a2',
  'app/api/sessions/route.ts': 'cb3cd96ba88a410d929bf1b7e84150c4c97b2995a869278195d4a972b7ca0260',
  'lib/handler-dialogues.ts': '0514880feb75d8fe3ce1c658633688f3a3b4f24ae2ab2c659307d9ff72f50cb7',
};
for (const [path, digest] of Object.entries(protocol)) {
  test('unchanged research protocol: ' + path, () => {
    const source = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    expect(createHash('sha256').update(source).digest('hex')).toBe(digest);
  });
}

// Run the actual round controller, intro and card in an isolated browser.
// Substitute external contexts and the unrelated screens at phase boundaries.
const stubs = `
  export const useSoundEnabled = () => ({});
  export const useMusicEnabled = () => ({});
  export const usePlayer = () => ({profile: {researchAnswersSubmitted: 0}});
  export const useNavVisibility = () => ({setNavHidden(){}});
  export const useSigint = () => ({triggerSigint(){}});
  export const HANDLER_DIALOGUES = {};
  export const hasSeenMoment = () => location.search === '?returning';
  export function markMomentSeen(){}
  export function playCommit(){}
  export function playCorrect(){}
  export function playWrong(){}
  export function playStreak(){}
  export const StartScreen = p => <button onClick={() => p.onStart('research')}>Start</button>;
  export const Handler = p => <button onClick={p.onDismiss}>Dismiss</button>;
  export const TutorialCard = p => <button onClick={() => p.onComplete(true)}>Train</button>;
  export const FeedbackCard = p => <button onClick={p.onNext}>Next</button>;
  export const RoundSummary = () => <div>Summary</div>;
  export const H2HLobby = null, H2HQueue = null, H2HCountdown = null,
    H2HMatch = null, H2HResult = null, RoguelikeRun = null;
  export default function Link(p){return <a {...p}/>;}
`;
test('signed-in profile gates research entry', () => {
  const source = readFileSync('components/StartScreen.tsx', 'utf8');
  expect(source).toMatch(
    /signedIn && profile\?\.displayName && \(\(\) => [\s\S]*handleStart\('research'\)/,
  );
  expect(source).toContain('!signedIn && !needsCallsign');
});

let styles: string;
let script: string;
test.beforeAll(async () => {
  styles = (
    await postcss([tailwind()]).process(readFileSync('app/globals.css', 'utf8'), {
      from: 'app/globals.css',
    })
  ).css;
  const bundle = await build({
    stdin: {
      contents: `
      import {createRoot} from 'react-dom/client';
      import {Game} from './components/Game';
      Math.random = () => 0;
      createRoot(document.body).render(<Game previewMode={location.search === '?preview'}/>);
    `,
      loader: 'tsx',
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    jsx: 'automatic',
    plugins: [
      {
        name: 'isolated-round',
        setup(api) {
          api.onResolve(
            {
              filter:
                /^(next\/link|\.\/(StartScreen|FeedbackCard|RoundSummary|Handler|TutorialCard|H2H\w+|RoguelikeRun)|@\/lib\/(useSoundEnabled|usePlayer|NavVisibilityContext|SigintContext|sounds|handler-dialogues))$/,
            },
            () => ({ path: 'context', namespace: 'fixture' }),
          );
          api.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
            contents: stubs,
            loader: 'tsx',
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });
  script = bundle.outputFiles[0].text;
});

const metadata = {
  cardSource: 'real',
  isPhishing: true,
  technique: 'fixture',
  secondaryTechnique: 'second',
  isGenaiSuspected: false,
  genaiConfidence: 'low',
  grammarQuality: 2,
  proseFluency: 3,
  personalizationLevel: 4,
  contextualCoherence: 5,
  difficulty: 'medium',
  datasetVersion: 'test',
};
for (const scenario of ['first', 'returning', 'preview']) {
  test('research round: ' + scenario, async ({ page }) => {
    const preview = scenario === 'preview';
    const width = scenario === 'first' ? 390 : 1280;
    await page.setViewportSize({ width, height: 844 });
    const deck = Array.from({ length: 10 }, (_, _idx) => ({
      _idx,
      type: 'email',
      from: 'Office <desk@example.test>',
      subject: 'Note ' + _idx,
      body: '[Details](https://example.test/notes)\n' + 'Line\n'.repeat(45),
      attachmentName: 'notes.txt',
      sentAt: '12:00',
      replyTo: 'reply@example.test',
    }));
    const checks: unknown[] = [],
      events: unknown[] = [],
      finishes: unknown[] = [];
    let sessionId: string | null = null;
    await page.route('**/*', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname === '/')
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
      if (url.pathname === '/api/cards/research') {
        sessionId = url.searchParams.get('sessionId');
        return route.fulfill({ json: deck });
      }
      if (url.pathname === '/api/cards/check') {
        const check = req.postDataJSON();
        checks.push(check);
        return route.fulfill({
          json: {
            ...metadata,
            cardId: 'id' + check.cardIndex,
            correct: checks.length % 2 === 1,
            streak: checks.length % 2,
            pointsEarned: 200,
            authStatus: 'fail',
            verifiedTimeMs: checks.length === 1 ? null : 9876,
            explanation: 'Example',
            clues: [],
          },
        });
      }
      if (url.pathname === '/api/answers') events.push(req.postDataJSON());
      if (url.pathname === '/api/sessions') finishes.push([req.method(), req.postDataJSON()]);
      return route.fulfill({ json: {} });
    });
    const origin = Date.UTC(2026, 0, 1);
    await page.clock.setFixedTime(origin);
    await page.goto('http://localhost/?' + scenario);
    await page.addStyleTag({ content: styles });
    await page.addScriptTag({ content: script });
    const button = (name: RegExp) => page.getByRole('button', { name });
    if (!preview) await button(/^Start$/).click();
    if (scenario === 'first') {
      await expect(page.getByText(/Sign-in required/)).toBeVisible();
      for (const href of ['/privacy', '/terms'])
        await expect(page.locator('a[href="' + href + '"]')).toHaveCount(1);
      for (const label of [/begin research/i, /Dismiss/, /Train/, /Dismiss/, /Dismiss/])
        await button(label).click();
    }
    for (let i = 0; i < 10; i++) {
      const index = (i + 1) % 10; // Fisher-Yates with random fixed at zero
      const start = origin + i * 3000;
      await expect(page.getByText('Note ' + index, { exact: true })).toBeVisible();
      await expect(button(/^(PHISHING|LEGIT)$/)).toHaveCount(0);
      await expect(page.getByText(/desk@example.test/)).toHaveCount(0);
      if (!i) {
        await button(/show sender email address/i).click();
        await expect(page.getByText(/desk@example.test/)).toBeVisible();
        await button(/hide sender email address/i).click();
        await expect(page.getByText(/notes.txt/)).toBeVisible();
        await page
          .getByText(/^Details/)
          .first()
          .click();
        await expect(page.getByText('https://example.test/notes', { exact: true })).toBeVisible();
        await button(/close URL inspector/i).click();
        const body = page.locator('.whitespace-pre-wrap').first();
        const metrics = await body.evaluate((el) => [el.clientWidth, el.clientHeight, el.scrollHeight]);
        expect(metrics).toEqual(width === 390 ? [350, 208, 1071] : [478, 1071, 1071]);
        await page
          .locator('.whitespace-pre-wrap')
          .first()
          .evaluate((el) => {
            Object.defineProperties(el, {
              scrollTop: { value: 377, writable: true },
              clientHeight: { value: 201 },
              scrollHeight: { value: 1000 },
            });
            el.dispatchEvent(new Event('scroll'));
            el.scrollTop = 0;
            el.dispatchEvent(new Event('scroll'));
          });
        await page.clock.setFixedTime(start + 100);
        await button(/guessing/i).click();
        await button(/change confidence/i).click();
        await expect(button(/^PHISHING$/)).toHaveCount(0);
      }
      await page.clock.setFixedTime(start + 1200);
      await button(/likely/i).press('Enter');
      const calls = button(/^(PHISHING|LEGIT)$/);
      await expect(calls).toHaveText([/PHISHING/, /LEGIT/]);
      const boxes = await calls.evaluateAll((nodes) =>
        nodes.map((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]),
      );
      expect(boxes[0]).toEqual(boxes[1]);
      await page.clock.setFixedTime(start + 3000);
      await calls.nth(i % 2).press('Enter');
      await expect(button(/^Next$/)).toBeVisible();
      if (!preview) {
        expect(sessionId).toMatch(/^[a-f0-9-]{36}$/);
        expect(checks[i]).toEqual({
          sessionId,
          cardIndex: index,
          userAnswer: i % 2 ? 'legit' : 'phishing',
          confidence: 'likely',
          streak: i % 2,
        });
        await expect.poll(() => events.length).toBe(i + 1);
        expect(events[i]).toEqual({
          answer: {
            ...metadata,
            sessionId,
            cardId: 'id' + index,
            type: 'email',
            userAnswer: i % 2 ? 'legit' : 'phishing',
            correct: i % 2 === 0,
            confidence: 'likely',
            timeFromRenderMs: 3000,
            verifiedTimeMs: i ? 9876 : null,
            timeFromConfidenceMs: 1800,
            confidenceSelectionTimeMs: 1200,
            scrollDepthPct: i ? 0 : 58,
            answerMethod: 'button',
            answerOrdinal: i + 1,
            streakAtAnswerTime: 1 - (i % 2),
            correctCountAtTime: Math.floor(i / 2) + 1,
            gameMode: 'research',
            isDailyChallenge: false,
            headersOpened: false,
            urlInspected: !i,
            authStatusSignal: 'fail',
            hasReplyTo: true,
            hasUrl: true,
            hasAttachment: true,
            hasSentAt: true,
          },
          session: {
            sessionId,
            gameMode: 'research',
            isDailyChallenge: false,
            startedAt: new Date(origin).toISOString(),
            completedAt: null,
            cardsAnswered: i + 1,
            finalScore: null,
            finalRank: null,
            deviceType: width < 768 ? 'mobile' : 'desktop',
            viewportWidth: width,
            viewportHeight: 844,
            referrer: '',
          },
        });
      }
      await button(/^Next$/).click();
    }
    await expect(page.getByText('Summary')).toBeVisible();
    expect(checks).toHaveLength(10);
    if (preview) {
      expect(sessionId).toBeNull();
      expect(events).toEqual([]);
      expect(finishes).toEqual([]);
    } else {
      await expect
        .poll(() => finishes)
        .toEqual([
          [
            'PATCH',
            {
              sessionId,
              finalScore: 2000,
              finalRank: 'CLICK_HAPPY',
              completedAt: new Date(origin + 30000).toISOString(),
              cardsAnswered: 10,
            },
          ],
        ]);
    }
  });
}
