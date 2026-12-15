import { test, expect } from '@playwright/test';
import { build } from 'esbuild';

// Exercise the real sign-in component without sending mail or creating accounts.
for (const existing of [false, true]) {
  test(
    'research entry agreement for ' + (existing ? 'returning' : 'new') + ' player',
    async ({ page }) => {
      const { outputFiles } = await build({
        stdin: {
          contents: `
          import { createRoot } from 'react-dom/client';
          import { AuthFlow } from './components/AuthFlow';
          createRoot(document.body).render(<AuthFlow headless
            onSignIn={async email => {
              sessionStorage.setItem('requested', email);
              return { error: null, existing: ${existing} };
            }}
            onVerifyCode={async (email, code) => {
              sessionStorage.setItem('verified', email + '/' + code);
              return { error: null };
            }}
          />);
        `,
          loader: 'tsx',
          resolveDir: process.cwd(),
        },
        bundle: true,
        write: false,
        jsx: 'automatic',
        plugins: [
          {
            name: 'local-links',
            setup(api) {
              api.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'link', namespace: 'fixture' }));
              api.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
                contents: 'export default function Link(p){return <a {...p}/>;}',
                loader: 'tsx',
                resolveDir: process.cwd(),
              }));
            },
          },
        ],
      });
      await page.route('**/*', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
      );
      await page.goto('http://localhost/');
      await page.addScriptTag({ content: outputFiles[0].text });
      const email = 'reader@example.test';
      await page.locator('input[type=email]').fill(email);
      await page.getByRole('button', { name: /send code/i }).press('Enter');
      expect(await page.evaluate(() => sessionStorage.getItem('requested'))).toBe(email);
      const code = page.locator('input[inputmode=numeric]');
      const checkbox = page.getByRole('checkbox');
      if (!existing) {
        await expect(code).toHaveCount(0);
        await expect(page.locator('a[href="/privacy"]')).toBeVisible();
        await expect(page.locator('a[href="/terms"]')).toBeVisible();
        const proceed = page.getByRole('button', { name: /continue/i });
        await expect(proceed).toBeDisabled();
        expect(await page.evaluate(() => localStorage.getItem('terms_agreed'))).toBeNull();
        await checkbox.press('Space');
        await proceed.press('Enter');
      }
      await expect(checkbox).toHaveCount(0);
      await expect(code).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('terms_agreed'))).toBe('1');
      await code.fill('12345');
      await code.press('Enter');
      expect(await page.evaluate(() => sessionStorage.getItem('verified'))).toBeNull();
      await code.fill('123456');
      await code.press('Enter');
      expect(await page.evaluate(() => sessionStorage.getItem('verified'))).toBe(email + '/123456');
    },
  );
}
