import { type Page, expect, test } from '@playwright/test';

import { controls, drag, posterAt, stepWidth } from './ring';

// Жести кільця hero (зміна 3d-home-poster-ring; spec home-page «Hero ring
// gestures», «Hero autoplay»). Автопрокрутку зупиняє кнопка: вона заважала б.
// Playwright WebKit на macOS не рендерить `preserve-3d`, тож постери там стоять не
// на своїх місцях: кліки по них — лише в Chromium.

const hero = (page: Page) => page.getByTestId('home-hero');
const stage = (page: Page) => hero(page).locator('[data-sway]').locator('..');
const pause = (page: Page) => controls(page).locator('[aria-pressed]');

async function expectCounter(page: Page, movie: number) {
    await expect(controls(page)).toHaveText(new RegExp(`^${ movie }\\s*/\\s*20$`));
}

async function open(page: Page, url = '/') {
    await page.goto(url);
    await pause(page).click();
}

test.describe('click', () => {
    test.skip(({ browserName }) => browserName === 'webkit', 'the ring in 3D is checked in Chromium');

    test('a poster on the right makes its movie current', async ({ page }) => {
        await open(page);

        const { x, y } = await posterAt(page, stage(page), 1);

        await page.mouse.click(x, y);

        await expectCounter(page, 2);
        await expect(page).toHaveURL('/');
    });

    for (const url of [ '/', '/uk' ]) {
        test(`${ url }: the front poster opens its movie`, async ({ page }) => {
            await open(page, url);

            const link = await hero(page).getByRole('link').first().getAttribute('href');
            const { x, y } = await posterAt(page, stage(page));

            expect(link).toMatch(url === '/uk' ? /^\/uk\/movies\/\d+/ : /^\/movies\/\d+/);
            await page.mouse.click(x, y);

            await expect(page).toHaveURL(link!);
        });
    }
});

test.describe('drag', () => {
    test.afterEach(async ({ page }, testInfo) => {
        // Перетягування не відкриває фільму. Пропущений тест сторінки не відкривав.
        if (testInfo.status !== 'skipped') {
            await expect(page).toHaveURL('/');
        }
    });

    test('left by a poster — the next movie', async ({ page }) => {
        await open(page);
        await drag(page, stage(page), 1);

        await expectCounter(page, 2);
    });

    test('left by two posters — two movies on', async ({ page }) => {
        test.skip(page.viewportSize()!.width < 768, 'two posters do not fit the screen');
        await open(page);
        await drag(page, stage(page), 2);

        await expectCounter(page, 3);
    });

    test('less than half a poster snaps back', async ({ page }) => {
        await open(page);
        await drag(page, stage(page), 0.4);

        await expectCounter(page, 1);
    });

    test('right from the first movie — the last one', async ({ page }) => {
        await open(page);
        await drag(page, stage(page), -1);

        await expectCounter(page, 20);
    });

    // Справжній жест пальцем: браузер сам ділить його за `touch-action`.
    test('a finger: down scrolls the page, across turns the ring', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'touch');
        await open(page);

        const client = await page.context().newCDPSession(page);
        const start = await posterAt(page, stage(page));

        await client.send('Input.synthesizeScrollGesture', { ...start, yDistance: -60, gestureSourceType: 'touch' });

        expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(30);
        await expectCounter(page, 1);

        const moved = await posterAt(page, stage(page));

        await client.send('Input.synthesizeScrollGesture', { ...moved, xDistance: -stepWidth(page), gestureSourceType: 'touch' });

        await expectCounter(page, 2);
    });
});

test('"More details" stays clickable', async ({ page }) => {
    await open(page);

    const link = page.getByRole('link', { name: 'More details' });
    const href = await link.getAttribute('href');

    await link.click();

    await expect(page).toHaveURL(href!);
});

test('a held ring holds the movie; released — the next one in five seconds', async ({ page }) => {
    await page.clock.install();
    await open(page);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));

    const { x, y } = await posterAt(page, stage(page));

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 30, y, { steps: 3 });
    // Миша зайнята кільцем, а фокус з клавіатури теж тримав би фільм.
    await pause(page).dispatchEvent('click');
    await expect(pause(page)).toHaveAttribute('aria-pressed', 'false');
    await page.clock.fastForward(10_000);
    await expectCounter(page, 1);

    await page.mouse.up();
    // «Відпущено» доходить до hero окремим рендером, і лише тоді починається
    // відлік. Час сторінки стоїть, тож ця пауза — справжня.
    await page.waitForTimeout(200);
    await page.clock.fastForward(4_800);
    await expectCounter(page, 1);
    await page.clock.fastForward(300);
    await expectCounter(page, 2);
});
