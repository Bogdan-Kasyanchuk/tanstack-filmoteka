import { type Page, expect, test } from '@playwright/test';

import { lowContrastText } from './contrast';
import { serveImages } from './images';

// spec accessibility «Text contrast» (polish-a11y-perf, D2, D11): замість усіх
// картинок — біла, найгірший фон для світлого тексту. Решту правил доступності
// перевіряє `a11y.spec.ts`.

const PAGES = [
    '/',
    '/movies',
    '/people',
    '/trending',
    '/movies/550',
    '/movies/550/similar',
    '/tv-shows/1396',
    '/tv-shows/1396/similar',
    '/tv-shows/1396/season/1',
    '/people/17288',
    '/search?query=the',
    '/nope'
];

test.skip(({ browserName }) => browserName === 'webkit', 'one engine is enough: colors are the same');

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, isMobile }) => {
    if (!isMobile) {
        await page.setViewportSize({ width: 1440, height: 900 });
    }

    await serveImages(page);
});

async function expectReadable(page: Page) {
    const failures = await lowContrastText(page);

    expect(failures.map(({ text, contrast, required }) => `${ contrast } < ${ required }: ${ text }`)).toEqual([]);
}

for (const url of PAGES) {
    test(`text of ${ url } is readable over white images`, async ({ page }) => {
        await page.goto(url, { waitUntil: 'networkidle' });

        await expectReadable(page);
    });
}

// Під вказівником фон картки світлішає.
test('the hovered title card is readable over a white backdrop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on touch screens');

    await page.goto('/movies/550/similar', { waitUntil: 'networkidle' });
    await page.getByRole('main').getByRole('link', { name: 'Back to movie' }).hover();

    await expectReadable(page);
});

// Перевірка самої перевірки: сірий на білому вона має побачити, чорний — ні.
test('the measurement sees low contrast', async ({ page }) => {
    await page.setContent('<body style="background:#fff"><p style="color:#999">Grey</p><p style="color:#000">Black</p><p style="color:rgb(0 0 0 / 0.4)">Faded</p></body>');

    const failures = await lowContrastText(page);

    // #999 на білому — 2.85; чорний 40 % — те саме, що #999.
    expect(failures).toEqual([
        { text: 'Grey', contrast: 2.85, required: 4.5 },
        { text: 'Faded', contrast: 2.85, required: 4.5 }
    ]);
});
