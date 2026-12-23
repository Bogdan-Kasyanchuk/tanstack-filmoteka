import { type Page, expect, test } from '@playwright/test';

import { serveImages } from './images';

// spec app-shell «Skip to content», «Page change is announced»
// (polish-a11y-perf, D4, D5).

const SEASON = '/tv-shows/1396/season/1';

const announcer = (page: Page) => page.getByTestId('route-announcer');
const skipLink = (page: Page) => page.getByRole('link', { name: 'Skip to content' });

// WebKit на macOS обходить посилання лише з Option.
const TAB = { chromium: 'Tab', firefox: 'Tab', webkit: 'Alt+Tab' };

// Усі заголовки, які оголосила область, — у порядку появи.
async function recordAnnouncements(page: Page) {
    await page.evaluate(() => {
        const live = document.querySelector('[data-testid="route-announcer"]')!;

        window.announced = [];
        new MutationObserver(() => {
            if (live.textContent) {
                window.announced.push(live.textContent);
            }
        }).observe(live, { childList: true, characterData: true, subtree: true });
    });
}

declare global {
    interface Window {
        announced: string[]
    }
}

const announced = (page: Page) => page.evaluate(() => window.announced);

async function open(page: Page, url: string) {
    await page.goto(url, { waitUntil: 'networkidle' });
    await recordAnnouncements(page);
}

test.beforeEach(async ({ page }) => {
    await serveImages(page);
});

test.describe('skip to content', () => {
    test('Tab, Enter, Tab leads past the header', async ({ page, browserName }) => {
        await page.goto('/movies', { waitUntil: 'networkidle' });

        await page.keyboard.press(TAB[ browserName ]);
        await expect(skipLink(page)).toBeFocused();
        await expect(skipLink(page)).toBeInViewport({ ratio: 1 });

        await page.keyboard.press('Enter');
        await expect(page.locator('main')).toBeFocused();

        // Початок основної області — під хедером, а не за ним.
        const header = (await page.getByRole('banner').boundingBox())!;
        const main = (await page.locator('main').boundingBox())!;

        expect(main.y).toBeGreaterThanOrEqual(header.y + header.height - 1);

        await page.keyboard.press(TAB[ browserName ]);
        await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
    });

    test('hidden from sight until focused, above the header with focus', async ({ page }) => {
        await page.goto('/movies', { waitUntil: 'networkidle' });

        expect((await skipLink(page).boundingBox())!.width).toBeLessThanOrEqual(1);

        await skipLink(page).focus();

        const box = (await skipLink(page).boundingBox())!;

        expect(box.height).toBe(40);
        expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.textContent, { x: box.x + 5, y: box.y + 20 }))
            .toBe('Skip to content');
    });

    test('the Ukrainian label', async ({ page, browserName }) => {
        await page.goto('/uk', { waitUntil: 'networkidle' });
        await page.keyboard.press(TAB[ browserName ]);

        await expect(page.getByRole('link', { name: 'Перейти до вмісту' })).toBeFocused();
    });

    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('leads past the header', async ({ page, browserName }) => {
            await page.goto('/movies');
            await page.keyboard.press(TAB[ browserName ]);
            await page.keyboard.press('Enter');
            await expect(page).toHaveURL(/#content$/);
            await page.keyboard.press(TAB[ browserName ]);

            await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
        });
    });
});

test.describe('page change', () => {
    test('from a card to the details: the title is announced, Tab leads to "Skip to content"', async ({ page, browserName }) => {
        // Картка тайтлу: деталі фільмів зі списків фікстури не мають.
        await open(page, '/tv-shows/1396/similar');
        await page.getByRole('main').getByRole('link', { name: 'Back to show' }).press('Enter');

        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Breaking Bad');
        await expect(announcer(page)).toHaveText('Breaking Bad | Filmoteka');
        await expect(page).toHaveTitle('Breaking Bad | Filmoteka');
        expect(await announced(page)).toEqual([ 'Breaking Bad | Filmoteka' ]);
        await expect(page.locator('#top')).toBeFocused();

        await page.keyboard.press(TAB[ browserName ]);
        await expect(skipLink(page)).toBeFocused();
    });

    test('Back is announced too and keeps the scroll position', async ({ page }) => {
        await open(page, '/movies');
        await page.evaluate(() => {
            window.scrollTo(0, 600);
        });
        // Роутер запам'ятовує позицію зі scroll-події.
        await page.waitForTimeout(300);
        await page.evaluate(() => {
            document.querySelector<HTMLAnchorElement>('footer a[href="/people"], header a[href="/people"]')!.click();
        });
        await expect(announcer(page)).toHaveText(/^People/);

        await page.goBack();
        await expect(announcer(page)).toHaveText(/^Movies/);
        await expect(page.locator('#top')).toBeFocused();
        await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(600);
    });

    test('next page of a list: the title is announced, the focus stays', async ({ page }) => {
        await open(page, '/movies');
        await page.getByRole('link', { name: 'Next page' }).press('Enter');

        await expect(page).toHaveURL(/page=2/);
        await expect(announcer(page)).toHaveText(/page 2/i);
        expect(await announced(page)).toHaveLength(1);
        expect(await page.evaluate(() => document.activeElement?.closest('nav')?.getAttribute('aria-label'))).toBe('Pagination');
    });

    test('an episode card: the focus is in the dialog, no announcement', async ({ page }) => {
        await open(page, SEASON);
        await page.getByRole('main').locator('a[href*="episode=1"]').first().press('Enter');

        await expect(page.getByRole('dialog')).toBeVisible();
        await expect(page).toHaveURL(/episode=1$/);
        await page.waitForTimeout(500);

        expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true);
        expect(await announced(page)).toEqual([]);
    });

    test('from the search popup to a page: the popup does not keep the focus', async ({ page }) => {
        await open(page, '/movies');
        await page.getByRole('banner').getByRole('link', { name: 'Search movies, TV shows and people' }).click();
        await page.getByRole('dialog').getByRole('textbox').fill('the');
        await page.getByRole('dialog').getByRole('textbox').press('Enter');

        await expect(page).toHaveURL(/\/search\?query=the/);
        await expect(page.locator('#top')).toBeFocused();
        await expect(announcer(page)).toHaveText('Results for “the” | Filmoteka');
    });

    test('search results are announced once', async ({ page }) => {
        await open(page, '/search?query=the');
        await page.getByRole('main').getByRole('textbox').fill('the wire');

        await expect(page.getByRole('status')).toHaveText('Results for “the wire”');
        await expect(page).toHaveTitle('Results for “the wire” | Filmoteka');
        await page.waitForTimeout(500);

        expect(await announced(page)).toEqual([]);
    });

    test('first load and an anchor: nothing is announced', async ({ page }) => {
        await open(page, '/movies/550');
        await expect(announcer(page)).toBeEmpty();

        await page.getByRole('main').locator('a[href="#videos"]').first().click();
        await page.waitForTimeout(500);

        expect(await announced(page)).toEqual([]);
    });
});
