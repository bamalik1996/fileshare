import { expect, test, type Page } from '@playwright/test';

/**
 * Smoke test for the homepage share tool.
 *
 * The tool's script lives in public/assets/js/home.js and reads server values
 * from window.ATS_HOME, so this checks the wiring end to end: no script
 * errors on load, text can be saved, and a file can be uploaded.
 *
 * Run against a local server:
 *   php artisan serve --port=8011
 *   PLAYWRIGHT_BASE_URL=http://127.0.0.1:8011 npx playwright test home-smoke --project=chromium
 */

// Use the installed Google Chrome and skip video (it needs an ffmpeg
// download), so the smoke test runs with no extra installs.
test.use({ channel: 'chrome', video: 'off' });

// Realtime (Reverb/Pusher) is usually not running locally; its connection
// noise is not what this test is about.
const IGNORED_ERRORS = [/websocket/i, /pusher/i, /reverb/i, /ws:\/\//i, /wss:\/\//i, /recaptcha/i, /ERR_CONNECTION_REFUSED/i];

function trackErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            errors.push(`console: ${msg.text()}`);
        }
    });
    return errors;
}

function unexpected(errors: string[]): string[] {
    return errors.filter((e) => !IGNORED_ERRORS.some((re) => re.test(e)));
}

test('homepage loads the share tool without script errors', async ({ page }) => {
    const errors = trackErrors(page);

    await page.goto('/');
    await page.waitForLoadState('load');

    const config = await page.evaluate(() => (window as any).ATS_HOME);
    expect(config).toBeTruthy();
    expect(config.routes.shareStoreText).toContain('/');
    expect(config.routes.mediaStore).toContain('/');

    // initializeApp() ran: it fills the IP chip from "…".
    await expect(page.locator('#userIp')).not.toHaveText('…', { timeout: 10_000 });

    // The realtime libraries (CDN) loaded and expose their globals.
    expect(await page.evaluate(() => typeof (window as any).Echo)).toBe('function');
    expect(await page.evaluate(() => typeof (window as any).Pusher)).toBe('function');

    expect(unexpected(errors)).toEqual([]);
});

test('text can be saved', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/');

    await page.locator('#textInput').fill('playwright smoke ' + Date.now());

    const saved = page.waitForResponse(
        (res) => res.request().method() === 'POST' && res.url().includes('/text') && res.status() < 400,
    );
    await page.locator('#saveBtn').click();
    await saved;

    expect(unexpected(errors)).toEqual([]);
});

// Guest shares belong to the uploader's IP, so a second browser on the same
// machine counts as the owner and gets the editable view, not the read-only
// viewer. The point here is that the server-rendered text reaches the tool.
test('a share link opens with the saved text', async ({ page, browser }) => {
    const text = 'viewer smoke ' + Date.now();
    await page.goto('/');
    await page.locator('#textInput').fill(text);
    const saved = page.waitForResponse(
        (res) => res.request().method() === 'POST' && res.url().includes('/text') && res.status() < 400,
    );
    await page.locator('#saveBtn').click();
    await saved;

    const link = page.locator('#sharePageLinkInput');
    await expect(link).toHaveValue(/\/s\//, { timeout: 10_000 });
    const shareUrl = await link.inputValue();

    // Open it as a different visitor (fresh context, no shared cookies).
    const visitor = await browser.newContext();
    const viewer = await visitor.newPage();
    const errors = trackErrors(viewer);
    await viewer.goto(shareUrl);

    await expect(viewer.locator('#textInput')).toHaveValue(text, { timeout: 10_000 });
    expect(unexpected(errors)).toEqual([]);

    await visitor.close();
});

test('a file can be uploaded and listed', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/');

    await page.locator('.modern-tab[data-tab="file"]').click();

    const uploaded = page.waitForResponse(
        (res) => res.request().method() === 'POST' && res.status() < 400 && /media|chunked-upload/.test(res.url()),
    );
    await page.locator('#fileInput').setInputFiles({
        name: 'smoke.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('playwright smoke upload ' + Date.now()),
    });
    await uploaded;

    await expect(page.locator('#fileGrid')).toContainText('smoke', { timeout: 15_000 });

    expect(unexpected(errors)).toEqual([]);
});
