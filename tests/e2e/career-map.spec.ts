import { type Page, expect, test } from '@playwright/test';

import { CODE_3D, SLOW, expectFramesStopped, pretendRealGpu, probe, requestsOf, servePosters, watchWebgl } from './webgl';

// Карта кар'єри на сторінці людини (3d-person-constellation): specs/person-page
// «Career map», «Career map departments», «Career map gestures» і scene-3d
// «Scenes that move only on input».
//
// Chromium у Playwright малює WebGL процесором і тому сам показує плоску карту;
// тести сцени видають його за відеокарту (`pretendRealGpu`). Частоту кадрів ця
// сцена не міряє, тож повільний рендер її не знімає.

const PERSON = '/people/17288';
// Найпомітніша зірка: 25 тисяч голосів, поруч нікого.
const TITLE = 'Inglourious Basterds';
const TITLE_ID = 16869;

const map = (page: Page, name: RegExp = /^(Career map|Карта кар’єри):/) => page.getByRole('main').getByRole('img', { name });
const flat = (page: Page) => map(page).locator('svg:has([data-stars])');
const stars = (page: Page) => map(page).locator('[data-stars] circle');
const canvas = (page: Page) => map(page).locator('canvas');
const tooltip = (page: Page) => map(page).locator('[role=tooltip]');
// Підписи сцени; ті самі на плоскій карті тоді сховано.
const sceneLabel = (page: Page, text: string) => map(page).locator('[aria-hidden] [data-label]', { hasText: text });
const tab = (page: Page, name: string) => page.getByRole('group', { name: 'Career map department' }).getByRole('button', { name });
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// Карта посередині екрана: над нею й під нею є куди гортати.
async function showMap(page: Page) {
    await map(page).evaluate(element => {
        element.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
}

async function openScene(page: Page, path = PERSON) {
    await pretendRealGpu(page);
    await page.goto(path, { waitUntil: 'networkidle' });
    await showMap(page);
    await expect(flat(page)).toBeHidden(SLOW);
    await expect(canvas(page)).toBeVisible();
}

// Де зірка на ПЛОСКІЙ карті: сцена мусить мати її там само.
async function starAt(page: Page, title = TITLE) {
    const box = (await map(page).boundingBox())!;
    const place = await map(page).locator('[data-label]', { hasText: title }).first().evaluate(label => [ label.style.left, label.style.top ].map(parseFloat));

    // Рамка панелі — 1 px.
    return { x: box.x + 1 + ((box.width - 2) * place[ 0 ]!) / 100, y: box.y + 1 + ((box.height - 2) * place[ 1 ]!) / 100 };
}

test.beforeEach(async ({ page }) => {
    await watchWebgl(page);
    await servePosters(page);
});

test.describe('flat map', () => {
    test('above the lists, 75 stars', async ({ page }) => {
        await page.goto(PERSON);

        await expect(map(page, /^Career map: Acting, 75 titles, 2001–2026$/)).toBeVisible();
        await expect(stars(page)).toHaveCount(75);

        const title = (await page.getByRole('heading', { name: 'Filmography' }).boundingBox())!;
        const panel = (await map(page).boundingBox())!;
        const list = (await page.getByRole('list', { name: /^Acting/ }).boundingBox())!;

        expect(panel.y).toBeGreaterThan(title.y + title.height);
        expect(list.y).toBeGreaterThan(panel.y + panel.height);
    });

    test('in Ukrainian', async ({ page }) => {
        await page.goto(`/uk${ PERSON }`);

        await expect(map(page, /^Карта кар’єри: Акторська гра, 75 робіт, 2001–2026$/)).toBeVisible();
        await expect(page.getByRole('group', { name: 'Відділ на карті кар’єри' }).getByRole('button')).toHaveText([ 'Акторська гра', 'Продюсування' ]);
    });

    test('another department: only the map changes', async ({ page }) => {
        await page.goto(PERSON, { waitUntil: 'networkidle' });
        await showMap(page);

        const before = await scrollY(page);

        await tab(page, 'Production').click();

        await expect(tab(page, 'Production')).toHaveAttribute('aria-pressed', 'true');
        await expect(map(page, /^Career map: Production, 11 titles/)).toBeVisible();
        await expect(stars(page)).toHaveCount(11);
        await expect(page.getByRole('heading', { level: 3 })).toHaveText([ 'Acting 86', 'Production 15' ]);
        await expect(page).toHaveURL(PERSON);
        expect(await scrollY(page)).toBe(before);
    });

    for (const width of [ 1440, 390 ]) {
        test(`labels do not overlap at ${ width }`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(PERSON, { waitUntil: 'networkidle' });

            for (const department of [ 'Acting', 'Production' ]) {
                await tab(page, department).click();
                await expect(map(page, new RegExp(`: ${ department },`))).toBeVisible();

                const panel = (await map(page).boundingBox())!;
                // Лише плоскі: WebKit на macOS показує поверх ще й сцену з такими самими.
                const boxes = (await map(page).locator('svg:has([data-stars]) ~ [data-label]').evaluateAll(labels => labels.map(label => label.getBoundingClientRect().toJSON() as DOMRect))).filter(box => box.width > 0);

                expect(boxes.length).toBeGreaterThan(2);
                expect(boxes.length).toBeLessThanOrEqual(width === 390 ? 4 : 6);

                boxes.forEach((a, index) => {
                    expect(a.left).toBeGreaterThanOrEqual(panel.x);
                    expect(a.right).toBeLessThanOrEqual(panel.x + panel.width);

                    for (const b of boxes.slice(index + 1)) {
                        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
                    }
                });
            }
        });
    }

    test('no 3D code on a device without a graphics card', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'WebKit малює справжньою відеокартою');

        const code = requestsOf(page, CODE_3D);

        await page.goto(PERSON, { waitUntil: 'networkidle' });
        await showMap(page);
        await page.waitForTimeout(500);

        expect(code).toEqual([]);
        await expect(flat(page)).toBeVisible();
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the flat map of the first department, no tabs', async ({ page }) => {
        await page.goto(PERSON);

        await expect(map(page, /: Acting, 75 titles/)).toBeVisible();
        await expect(stars(page)).toHaveCount(75);
        await expect(page.locator('[data-career-tabs]')).toBeHidden();
    });
});

test.describe('scene', () => {
    test('a star is where it was on the flat map; a click opens the title', async ({ page }) => {
        await openScene(page);

        const { x, y } = await starAt(page);

        await page.mouse.move(x, y);

        await expect(tooltip(page)).toContainText(TITLE);
        await expect(tooltip(page)).toContainText('2009 · as Lt. Archie Hicox', { ignoreCase: true });

        // Підказка вміщається в карту.
        const box = (await tooltip(page).boundingBox())!;
        const panel = (await map(page).boundingBox())!;

        expect(box.x).toBeGreaterThanOrEqual(panel.x);
        expect(box.y).toBeGreaterThanOrEqual(panel.y);
        expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
        expect(box.y + box.height).toBeLessThanOrEqual(panel.y + panel.height);

        await page.mouse.click(x, y);
        await expect(page).toHaveURL(`/movies/${ TITLE_ID }`);
    });

    test('the title opens in the language of the page', async ({ page }) => {
        await openScene(page, `/uk${ PERSON }`);

        // Та сама зірка, але українською: перша за голосами — перший підпис.
        const title = (await map(page).locator('[data-label]').first().textContent())!;
        const { x, y } = await starAt(page, title);

        await page.mouse.click(x, y);
        await expect(page).toHaveURL(`/uk/movies/${ TITLE_ID }`);
    });

    test('dragged by a star: the map turns, stops at its limit, nothing opens', async ({ page }) => {
        await openScene(page);

        const { x, y } = await starAt(page);
        const label = sceneLabel(page, TITLE);
        const place = async () => (await label.boundingBox())!;
        const before = await place();

        const drag = async (distance: number) => {
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + distance, y, { steps: 5 });
            await page.mouse.up();
            await expectFramesStopped(page);
        };

        await drag(150);

        const turned = await place();

        expect(Math.abs(turned.x - before.x) + Math.abs(turned.y - before.y)).toBeGreaterThan(3);
        await expect(page).toHaveURL(PERSON);

        // 150 px — вже межа (35°): ще стільки ж нічого не змінює.
        await drag(150);

        const limit = await place();

        expect(Math.abs(limit.x - turned.x)).toBeLessThan(2);
        await expect(page).toHaveURL(PERSON);
    });

    test('nobody touches it — no frames; another department — its stars', async ({ page }) => {
        await openScene(page);
        await expectFramesStopped(page);

        const { draws } = await probe(page);

        await tab(page, 'Production').click();

        await expect(sceneLabel(page, TITLE)).toHaveCount(0);
        await expect.poll(async () => (await probe(page)).draws, SLOW).toBeGreaterThan(draws);
        await expectFramesStopped(page);

        const { x, y } = await starAt(page, 'Assassin\'s Creed');

        await page.mouse.move(x, y);
        await expect(tooltip(page)).toContainText('as Producer');
    });

    test('the wheel scrolls the page', async ({ page, isMobile }) => {
        test.skip(isMobile, 'mouse');
        await openScene(page);

        const { x, y } = await starAt(page);
        const before = await scrollY(page);

        await page.mouse.move(x, y);
        await page.mouse.wheel(0, 200);

        await expect.poll(() => scrollY(page)).toBeGreaterThan(before + 100);
    });

    // Справжній жест пальцем: браузер сам ділить його за `touch-action`.
    test('a finger: down scrolls the page, across turns the map', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'touch');
        await openScene(page);

        const client = await page.context().newCDPSession(page);
        const label = sceneLabel(page, TITLE);
        const start = await starAt(page);
        const before = await scrollY(page);

        await client.send('Input.synthesizeScrollGesture', { ...start, yDistance: -150, gestureSourceType: 'touch' });

        expect(await scrollY(page) - before).toBeGreaterThan(80);

        await showMap(page);

        const from = await starAt(page);
        const still = (await label.boundingBox())!;

        await client.send('Input.synthesizeScrollGesture', { ...from, xDistance: 100, gestureSourceType: 'touch' });

        await expect.poll(async () => Math.abs((await label.boundingBox())!.x - still.x), SLOW).toBeGreaterThan(2);
        await expect(page).toHaveURL(PERSON);
    });

    test('a finger: a tap shows the tooltip, a tap past the stars hides it, the second one opens the title', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'touch');
        await openScene(page);

        const { x, y } = await starAt(page);
        const panel = (await map(page).boundingBox())!;

        await page.touchscreen.tap(x, y);
        await expect(tooltip(page)).toContainText(TITLE);
        await expect(page).toHaveURL(PERSON);

        await page.touchscreen.tap(panel.x + panel.width / 2, panel.y + 12);
        await expect(tooltip(page)).toHaveCount(0);

        await page.touchscreen.tap(x, y);
        await expect(tooltip(page)).toContainText(TITLE);
        await page.touchscreen.tap(x, y);
        await expect(page).toHaveURL(`/movies/${ TITLE_ID }`);
    });

    test('a tap on the tooltip opens the title', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'touch');
        await openScene(page);

        const { x, y } = await starAt(page);

        await page.touchscreen.tap(x, y);

        const box = (await tooltip(page).boundingBox())!;

        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page).toHaveURL(`/movies/${ TITLE_ID }`);
    });
});
