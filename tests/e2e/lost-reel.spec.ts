import { type CDPSession, type Page, expect, test } from '@playwright/test';

import { REEL_DESKTOP, REEL_MOBILE, type ReelFrame } from '../../src/components/shell/reelLayout';

import { CODE_3D, SLOW, TEXTURE, expectFramesStopped, faceKey, pretendRealGpu, probe, requestsOf, servePosters, watchWebgl } from './webgl';

// Постери, що падають на 404 (3d-404-lost-reel; spec app-shell «Falling posters on
// the not-found page», «Grab and throw the posters», scene-3d «Scenes that come to
// rest»).
//
// Chromium малює сцену процесором, ~10 кадрів/с: сцену чесно зняла б перевірка
// частоти. Тому годинник сторінки зупинено, а кадри рухає тест (`frames`).

const NOT_FOUND = '/this-page-does-not-exist';
const FRAME_MS = 33;

const backdrop = (page: Page) => page.getByTestId('reel-backdrop');
const canvas = (page: Page) => page.getByRole('main').locator('canvas');
const reel = (page: Page) => (page.viewportSize()!.width < 768 ? REEL_MOBILE : REEL_DESKTOP);

async function expectScene(page: Page) {
    await expect(canvas(page)).toBeVisible(SLOW);
    await expect(backdrop(page)).toBeHidden(SLOW);
}

async function expectFlat(page: Page) {
    await expect(canvas(page)).toHaveCount(0);
    await expect(backdrop(page)).toBeVisible();
}

async function stopClock(page: Page) {
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
}

async function openStopped(page: Page) {
    await page.clock.install();
    await page.goto(NOT_FOUND);
    await expectScene(page);
    await stopClock(page);
}

async function frames(page: Page, seconds: number, ms = FRAME_MS) {
    for (let time = 0; time < seconds * 1000; time += ms) {
        await page.clock.fastForward(ms);
    }
}

function keyOf(frame: ReelFrame) {
    const [ x, y ] = frame.rotate.map(degrees => degrees * Math.PI / 180) as [ number, number ];

    return faceKey(Math.cos(x) * Math.cos(y));
}

// Де постер на екрані: з матриці, яку three.js востаннє віддав відеокарті.
async function posterAt(page: Page, index: number) {
    const { frames: list, perspective } = reel(page);
    const box = (await canvas(page).boundingBox())!;
    const place = (await probe(page)).places[ keyOf(list[ index ]!) ];

    expect(place, `постер ${ index } намальовано`).toBeDefined();

    const scale = 100 * perspective / -place![ 2 ];

    return { x: box.x + box.width / 2 + place![ 0 ] * scale, y: box.y + box.height / 2 - place![ 1 ] * scale };
}

// Звідки постер упав: плоска рамка схована, але лишається на своєму місці.
async function flatAt(page: Page, index: number) {
    const kind = reel(page) === REEL_MOBILE ? 'mobile' : 'desktop';
    const box = (await backdrop(page).locator(`[data-frame="${ kind }"]`).nth(index).boundingBox())!;

    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.beforeEach(async ({ page }) => {
    await watchWebgl(page);
    await servePosters(page);
    await pretendRealGpu(page);
});

test.describe('fall', () => {
    test('opened directly: posters replace the flat decor, fall and come to rest', async ({ page }) => {
        const textures = requestsOf(page, TEXTURE);

        await openStopped(page);

        const count = reel(page).frames.length;
        const before = await flatAt(page, 0);

        expect(textures).toHaveLength(count);

        await frames(page, 6);

        const box = (await canvas(page).boundingBox())!;

        expect((await posterAt(page, 0)).y).toBeGreaterThan(before.y + 200);

        for (let index = 0; index < count; index++) {
            const { x, y } = await posterAt(page, index);

            expect(x).toBeGreaterThan(box.x);
            expect(x).toBeLessThan(box.x + box.width);
            expect(y).toBeGreaterThan(box.y + box.height * 0.6);
            expect(y).toBeLessThan(box.y + box.height);
        }

        // Час іде, а кадрів немає.
        const { draws } = await probe(page);

        await frames(page, 1);
        expect((await probe(page)).draws).toBe(draws);

        await page.clock.resume();
        await expectFramesStopped(page);
        await expectScene(page);
    });

    test('after a client navigation', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.getByRole('main').getByRole('link', { name: 'Missing movie' }).click();

        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('404');
        await expectScene(page);
    });

    test('the home link works while the posters fall', async ({ page }) => {
        await openStopped(page);
        await frames(page, 0.6);
        await page.clock.resume();
        await page.getByRole('main').getByRole('link', { name: 'Back to home page' }).click();

        await expect(page).toHaveURL(/:3000\/$/);
        await expect(page.getByTestId('home-hero')).toBeVisible(SLOW);
    });

    test('the trends failed: empty frames fall, the page stays', async ({ page }) => {
        const textures = requestsOf(page, TEXTURE);

        await page.route('**/_serverFn/**', route => route.fulfill({ status: 500, body: 'TMDB is down' }));
        await openStopped(page);

        const before = await flatAt(page, 0);

        await frames(page, 2);

        expect((await posterAt(page, 0)).y).toBeGreaterThan(before.y + 200);
        expect(textures).toEqual([]);
        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('404');
    });

});

test.describe('grab and throw', () => {
    // Постери в купі частково накривають один одного: беремо найближчий до камери,
    // його середину не закриває ніхто.
    async function topmost(page: Page) {
        const { places } = await probe(page);
        const depths = reel(page).frames.map(frame => places[ keyOf(frame) ]![ 2 ]);

        return depths.indexOf(Math.max(...depths));
    }

    async function openSettled(page: Page) {
        await openStopped(page);
        await frames(page, 3);
    }

    // Взяти мишею верхній постер купи.
    async function grabTopmost(page: Page) {
        const cursor = () => page.evaluate(() => document.body.style.cursor);

        // Дно блоку — нижче за вікно 720.
        await page.evaluate(() => {
            window.scrollTo(0, 120);
        });

        const index = await topmost(page);
        const from = await posterAt(page, index);

        await page.mouse.move(from.x, from.y);
        await expect.poll(cursor).toBe('grab');
        await page.mouse.down();
        await expect.poll(cursor).toBe('grabbing');

        return { index, from };
    }

    test('with a mouse: it follows the pointer and flies on when let go', async ({ page }) => {
        await openSettled(page);

        const { index, from } = await grabTopmost(page);
        const width = page.viewportSize()!.width;
        const lift = { x: from.x, y: from.y - 120 };

        await page.mouse.move(lift.x, lift.y);
        await frames(page, 0.6);

        const held = await posterAt(page, index);

        expect(Math.hypot(held.x - lift.x, held.y - lift.y)).toBeLessThan(12);

        // Ривок у бік середини екрана.
        const way = Math.sign(width / 2 - held.x);

        for (let step = 1; step <= 5; step++) {
            await page.mouse.move(lift.x + way * step * width * 0.04, lift.y);
            await frames(page, 0.033);
        }

        const released = await posterAt(page, index);

        await page.mouse.up();
        await frames(page, 0.12);

        expect(((await posterAt(page, index)).x - released.x) * way).toBeGreaterThan(8);

        await frames(page, 2);

        const box = (await canvas(page).boundingBox())!;
        const landed = await posterAt(page, index);

        expect(landed.y).toBeGreaterThan(box.y + box.height * 0.6);
        expect(landed.y).toBeLessThan(box.y + box.height);
        expect(landed.x).toBeGreaterThan(box.x);
        expect(landed.x).toBeLessThan(box.x + box.width);
    });

    // Після спокою частоту міряють заново, тож час рішення точний. Він має бути
    // коротшим за саме падіння (на mobile — від 3.4 с): інакше на слабкому пристрої
    // сцена засинала б раніше, ніж її визнають надто повільною.
    test('ten frames a second for about three seconds: the flat decor returns', async ({ page }) => {
        await openStopped(page);
        await frames(page, 6);
        await grabTopmost(page);
        await frames(page, 3.4, 100);

        await expectFlat(page);
        await page.mouse.up();
        await expect(page.getByRole('main').getByRole('link', { name: 'Back to home page' })).toBeVisible();
    });

    test.describe('with a finger', () => {
        test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || !isMobile, 'Дотики через CDP — лише проєкт mobile');

        const touch = (client: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: { x: number, y: number }) => (
            client.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [ point ] : [] })
        );
        const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

        async function swipeUp(page: Page, client: CDPSession, from: { x: number, y: number }) {
            await touch(client, 'touchStart', from);

            for (let step = 1; step <= 8; step++) {
                await touch(client, 'touchMove', { x: from.x, y: from.y - step * 15 });
                await frames(page, 0.033);
            }
        }

        test('on a poster it moves the poster, not the page', async ({ page }) => {
            await openSettled(page);

            const client = await page.context().newCDPSession(page);
            const index = await topmost(page);
            const from = await posterAt(page, index);

            await swipeUp(page, client, from);
            await frames(page, 0.4);

            expect(await scrolled(page)).toBe(0);
            expect((await posterAt(page, index)).y).toBeLessThan(from.y - 90);

            await touch(client, 'touchEnd');
        });

        test('beside the posters it scrolls the page', async ({ page }) => {
            await openSettled(page);

            const client = await page.context().newCDPSession(page);
            const box = (await canvas(page).boundingBox())!;

            // Нижче за підлогу постерів не буває.
            await swipeUp(page, client, { x: box.x + box.width / 2, y: box.y + box.height - 8 });
            await touch(client, 'touchEnd');

            await expect.poll(() => scrolled(page)).toBeGreaterThan(50);
        });

        test('an interrupted gesture drops the poster, and it can be taken again', async ({ page }) => {
            await openSettled(page);

            const client = await page.context().newCDPSession(page);
            const index = await topmost(page);
            const from = await posterAt(page, index);

            await swipeUp(page, client, from);
            await touch(client, 'touchCancel');
            await frames(page, 2);

            expect((await posterAt(page, index)).y).toBeGreaterThan(from.y - 60);

            const again = await topmost(page);
            const dropped = await posterAt(page, again);

            await swipeUp(page, client, dropped);
            await frames(page, 0.4);

            expect((await posterAt(page, again)).y).toBeLessThan(dropped.y - 90);

            await touch(client, 'touchEnd');
        });
    });
});

test.describe('no 3D code', () => {
    test('with reduced motion; turned on later, it takes the scene away', async ({ page }) => {
        const code = requestsOf(page, CODE_3D);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(NOT_FOUND, { waitUntil: 'networkidle' });
        await page.waitForTimeout(500);

        await expectFlat(page);
        expect(code).toEqual([]);
        expect((await probe(page)).contexts).toBe(0);

        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expectScene(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expectFlat(page);
    });

    test('on the error page', async ({ page }) => {
        const code = requestsOf(page, CODE_3D);

        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.route('**/_serverFn/**', route => route.fulfill({ status: 500, body: 'TMDB is down' }));
        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();

        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Something went wrong', SLOW);
        await page.waitForTimeout(500);
        await expectFlat(page);
        expect(code).toEqual([]);
    });
});
