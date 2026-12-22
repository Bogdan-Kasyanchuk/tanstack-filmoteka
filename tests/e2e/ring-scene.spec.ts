import { type Page, expect, test } from '@playwright/test';

import { controls, drag, next, posterAt } from './ring';
import { SLOW, pretendRealGpu, probe, servePosters, watchWebgl } from './webgl';

// 3D-двійник кільця hero на опорному роуті `/e2e-ring` (зміна 3d-home-poster-ring,
// D10, D12) і перевірка частоти кадрів, спільна для всіх сцен (spec scene-3d «Too
// slow for the scene»).
//
// Chromium малює сцену процесором, і під навантаженням паралельних тестів це
// ~10 кадрів/с: за три секунди сцена чесно поступилася б плоскій версії. Тому
// жести йдуть з reduced motion (кадри лише на прохання, частоту не міряємо), а
// рух — із зупиненим годинником, де частоту кадрів задає тест.

const canvas = (page: Page) => page.getByTestId('ring').locator('canvas');
const flat = (page: Page) => page.getByTestId('ring').locator('[data-ring] img').first();
const output = (page: Page) => page.locator('output');

async function expectCounter(page: Page, movie: number) {
    await expect(controls(page)).toHaveText(new RegExp(`^${ movie }\\s*/\\s*20$`));
}

async function expectScene(page: Page) {
    await expect(flat(page)).toBeHidden(SLOW);
    await expect(canvas(page)).toBeVisible();
}

async function openStill(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/e2e-ring');
    await expectScene(page);
}

test.beforeEach(async ({ page }) => {
    await watchWebgl(page);
    await servePosters(page);
    await pretendRealGpu(page);
});

test.describe('gestures', () => {
    test('a side poster comes to the front, the front one opens', async ({ page }) => {
        await openStill(page);

        const side = await posterAt(page, canvas(page), 1);
        const front = await posterAt(page, canvas(page));

        await page.mouse.click(side.x, side.y);
        await expectCounter(page, 2);
        await expect(output(page)).toContainText('opened: none');

        await page.mouse.click(front.x, front.y);
        await expect(output(page)).toContainText('opened: 2');
        await expectCounter(page, 2);
    });

    test('dragged by a poster — the next movie, nothing opens', async ({ page }) => {
        await openStill(page);
        await drag(page, canvas(page), 1);

        await expectCounter(page, 2);
        await expect(output(page)).toHaveText('opened: none, dragging: false');
    });

    test('reduced motion: the step has no positions in between', async ({ page }) => {
        await openStill(page);

        const before = (await probe(page)).draws;

        await next(page).click();
        await expect.poll(async () => (await probe(page)).draws, SLOW).toBeGreaterThan(before);
        await page.waitForTimeout(500);

        const { angles } = await probe(page);

        expect(angles.length).toBeGreaterThan(0);

        // Кожен постер — рівно на одному з десяти місць.
        for (const angle of angles) {
            expect(Math.abs(angle / 36 - Math.round(angle / 36))).toBeLessThan(0.01);
        }
    });
});

// Час сторінки в руках тесту: сцена малює кадр лише тоді, коли його рухають.
test.describe('with the clock stopped', () => {
    async function openStopped(page: Page) {
        await page.clock.install();
        await page.goto('/e2e-ring');
        await expectScene(page);
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
    }

    async function frames(page: Page, count: number, ms: number) {
        for (let frame = 0; frame < count; frame++) {
            await page.clock.fastForward(ms);
        }
    }

    test('"Next movie" turns the ring: the second movie is in front', async ({ page }) => {
        await openStopped(page);
        await next(page).click();
        await expectCounter(page, 2);
        // Поворот триває 0.8 s.
        await frames(page, 45, 33);

        const { x, y } = await posterAt(page, canvas(page));

        await page.mouse.click(x, y);

        await expect(output(page)).toContainText('opened: 2');
    });

    test('ten frames a second: the flat ring returns with the same movie', async ({ page }) => {
        const problems: string[] = [];

        page.on('pageerror', error => problems.push(error.message));
        await openStopped(page);
        await next(page).click();
        // Рішення — за близько 3 с, але заміри йдуть вікнами: якщо перше почалося ще до зупинки
        // годинника, рішення дає лише друге.
        await frames(page, 60, 100);

        await expect(canvas(page)).toHaveCount(0);
        await expect(flat(page)).toBeVisible();
        await expectCounter(page, 2);
        await next(page).click();
        await expectCounter(page, 3);
        expect(problems).toEqual([]);
    });

    test('thirty frames a second (power saving): the scene stays', async ({ page }) => {
        await openStopped(page);
        await frames(page, 150, 33);

        await expect(canvas(page)).toBeVisible();
        await expect(flat(page)).toBeHidden();
    });

    test('back from a hidden tab: the scene stays', async ({ page }) => {
        const show = (state: 'hidden' | 'visible') => page.evaluate(value => {
            Object.defineProperty(document, 'visibilityState', { get: () => value, configurable: true });
            document.dispatchEvent(new Event('visibilitychange'));
        }, state);

        await openStopped(page);

        for (let round = 0; round < 12; round++) {
            await show('hidden');
            await page.clock.fastForward(60_000);
            await show('visible');
            await frames(page, 3, 16);
        }

        await expect(canvas(page)).toBeVisible();
        await expect(flat(page)).toBeHidden();
    });
});
