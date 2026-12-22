import { type Page, expect, test } from '@playwright/test';

// 3D-сцени (зміна r3f-foundation, D10; spec scene-3d) на опорному роуті
// `/e2e-scene`: дві сцени, угорі й далеко під першим екраном.
//
// Chromium у Playwright малює WebGL процесором (SwiftShader), тож сам показує
// плоску версію — це й перевіряє «Software rendering». Для решти сценаріїв
// `pretendRealGpu` підміняє лише назву рендера; кадри справжні. WebKit підміни
// не потребує. Перемикача в коді сайту немає.

const SCENE = '/e2e-scene';
const CODE_3D = /\/deps\/(three|@react-three|react-three)|HelloPosterScene/;
const TEXTURE = /image\.tmdb\.org.*\?texture$/;
// Код 3D у dev — кілька мегабайтів без мініфікації, малює його процесор.
const SLOW = { timeout: 20_000 };

type Probe = {
    // Скільки разів сторінка просила контекст WebGL 2.
    contexts: number,
    draws: number,
    // Кути постера (градуси) — з матриць, які three.js віддає відеокарті.
    angles: number[]
};

declare global {
    interface Window {
        probe: Probe
    }
}

async function watchWebgl(page: Page) {
    await page.addInitScript(() => {
        const probe: Probe = { contexts: 0, draws: 0, angles: [] };
        const { getContext } = HTMLCanvasElement.prototype;
        const { drawElements, uniformMatrix4fv } = WebGL2RenderingContext.prototype;

        window.probe = probe;

        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
            probe.contexts += args[ 0 ] === 'webgl2' ? 1 : 0;

            return Reflect.apply(getContext, this, args);
        } as typeof getContext;

        WebGL2RenderingContext.prototype.drawElements = function (...args) {
            probe.draws += 1;

            return drawElements.apply(this, args);
        };

        WebGL2RenderingContext.prototype.uniformMatrix4fv = function (this: WebGL2RenderingContext, ...args: unknown[]) {
            const matrix = args[ 2 ] as Float32Array;

            // modelView меша: афінна (на відміну від проєкції) і повернута
            // навколо Y (на відміну від матриці камери).
            if (matrix[ 15 ] === 1 && matrix[ 8 ] !== 0) {
                probe.angles.push(Math.atan2(matrix[ 8 ]!, matrix[ 0 ]!) * 180 / Math.PI);
            }

            return Reflect.apply(uniformMatrix4fv, this, args);
        } as typeof uniformMatrix4fv;
    });
}

async function pretendRealGpu(page: Page) {
    if (page.context().browser()?.browserType().name() !== 'chromium') {
        return;
    }

    await page.addInitScript(() => {
        const UNMASKED_RENDERER_WEBGL = 0x9246;
        const { getParameter } = WebGL2RenderingContext.prototype;

        WebGL2RenderingContext.prototype.getParameter = function (name) {
            return name === UNMASKED_RENDERER_WEBGL ? 'ANGLE (NVIDIA GeForce RTX 3060)' : getParameter.call(this, name);
        };
    });
}

// Постери — локальний файл. Як CDN TMDB: дозвіл CORS лише на запит з `Origin`.
async function servePosters(page: Page) {
    await page.route('https://image.tmdb.org/**', route => {
        const origin = route.request().headers().origin;

        return route.fulfill({
            path: 'public/apple-touch-icon.png',
            headers: origin ? { 'Access-Control-Allow-Origin': '*' } : {}
        });
    });
}

function requestsOf(page: Page, pattern: RegExp) {
    const urls: string[] = [];

    page.on('request', request => {
        if (pattern.test(request.url())) {
            urls.push(request.url());
        }
    });

    return urls;
}

function place(page: Page, which: 'top' | 'bottom' = 'top') {
    const root = page.getByTestId(`scene-${ which }`);

    return { root, flat: root.locator('img'), canvas: root.locator('canvas') };
}

async function expectScene(page: Page, which: 'top' | 'bottom' = 'top') {
    const { canvas, flat } = place(page, which);

    await expect(flat).toBeHidden(SLOW);
    await expect(canvas).toBeVisible();
}

async function expectFlat(page: Page) {
    const { canvas, flat } = place(page);

    await expect(canvas).toHaveCount(0, SLOW);
    await expect(flat).toBeVisible();
}

const probe = (page: Page) => page.evaluate(() => window.probe);

async function expectFramesStopped(page: Page) {
    await expect.poll(async () => {
        const before = (await probe(page)).draws;

        await page.waitForTimeout(500);

        return (await probe(page)).draws - before;
    }, SLOW).toBe(0);
}

async function expectFramesRunning(page: Page) {
    const before = (await probe(page)).draws;

    await expect.poll(async () => (await probe(page)).draws, SLOW).toBeGreaterThan(before + 12);
}

test.beforeEach(async ({ page }) => {
    await watchWebgl(page);
    await servePosters(page);
});

test.describe('flat version', () => {
    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('is in the server response', async ({ page }) => {
            await page.goto(SCENE);

            await expect(place(page).flat).toBeVisible();
            await expect(page.locator('canvas')).toHaveCount(0);
        });
    });

    test('software rendering: no canvas, no 3D code', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'WebKit does not render in software here');

        const code = requestsOf(page, CODE_3D);

        await page.goto(SCENE);
        // Пристрій уже перевірено — рішення прийняте.
        await expect.poll(async () => (await probe(page)).contexts, SLOW).toBe(1);
        await page.waitForLoadState('networkidle');

        await expectFlat(page);
        expect(code).toEqual([]);
    });

    test('data saver: no canvas, no 3D code', async ({ page }) => {
        const code = requestsOf(page, CODE_3D);

        await pretendRealGpu(page);
        await page.addInitScript(() => {
            Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true }), configurable: true });
        });
        await page.goto(SCENE);
        await expect.poll(async () => (await probe(page)).contexts, SLOW).toBe(1);
        await page.waitForLoadState('networkidle');

        await expectFlat(page);
        expect(code).toEqual([]);
    });

    for (const path of [ '/', '/movies/550' ]) {
        test(`${ path } has no scene and asks for no 3D code`, async ({ page }) => {
            const code = requestsOf(page, CODE_3D);

            await pretendRealGpu(page);
            await page.goto(path, { waitUntil: 'networkidle' });

            await expect(page.getByRole('main')).toBeVisible();
            expect(code).toEqual([]);
        });
    }
});

test.describe('scene', () => {
    test.beforeEach(async ({ page }) => {
        await pretendRealGpu(page);
    });

    test('replaces the flat version in the same place', async ({ page }) => {
        const problems: string[] = [];

        page.on('pageerror', error => problems.push(error.message));
        page.on('console', message => {
            const text = message.text();
            // Fiber 9 створює застарілий `THREE.Clock`; рядки драйвера Chromium
            // пише про знімки екрана.
            const known = text.includes('THREE.Clock: This module has been deprecated') || text.includes('GL Driver Message');

            if ([ 'error', 'warning' ].includes(message.type()) && !known) {
                problems.push(text);
            }
        });

        await page.goto(SCENE);

        const { root, flat } = place(page);

        await expect(flat).toBeVisible();

        const before = await root.boundingBox();

        await expectScene(page);
        expect(await root.boundingBox()).toEqual(before);

        // Полотно не порожнє: плоска версія схована, тож кольори — від сцени.
        // Скриншот, а не `readPixels`: після кадру буфер WebGL очищається.
        const image = (await root.screenshot()).toString('base64');
        const colours = await page.evaluate(async data => {
            const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${ data }`)).blob());
            const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
            const context = canvas.getContext('2d')!;

            context.drawImage(bitmap, 0, 0);

            return new Set(new Uint32Array(context.getImageData(0, 0, bitmap.width, bitmap.height).data.buffer)).size;
        }, image);

        expect(colours).toBeGreaterThan(50);
        expect(problems).toEqual([]);
    });

    test.describe('same poster', () => {
        // За щільності 1 `<img>` бере w342 — той самий розмір, що й текстура.
        test.use({ deviceScaleFactor: 1 });

        test('already shown in the page, still loads as a texture', async ({ page }) => {
            const textures = requestsOf(page, TEXTURE);

            await page.goto(SCENE);

            const shown = await place(page).flat.evaluate((image: HTMLImageElement) => image.currentSrc);

            await expectScene(page);
            // Інша адреса — свій запис у кеші браузера.
            expect(textures).toEqual([ `${ shown }?texture` ]);
        });
    });

    test('keyboard focus skips the canvas', async ({ page, browserName }) => {
        test.skip(browserName === 'webkit' && process.platform === 'win32', 'WebKit on Windows never focuses links');

        await page.goto(SCENE);
        await expectScene(page);

        const visited: string[] = [];

        // WebKit обходить посилання лише з Alt, як Safari за замовчуванням.
        for (let step = 0; step < 25; step++) {
            await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
            visited.push(await page.evaluate(() => {
                const element = document.activeElement!;

                return element.closest('[data-testid^="scene-"]') ? 'scene' : element.tagName;
            }));
        }

        expect(visited).toContain('A');
        expect(visited).not.toContain('scene');
    });

    test('a scene far below loads only when scrolled to', async ({ page }) => {
        await page.goto(SCENE);
        await expectScene(page);
        await expect(place(page, 'bottom').canvas).toHaveCount(0);

        await place(page, 'bottom').root.scrollIntoViewIfNeeded();
        await expectScene(page, 'bottom');
    });
});

test.describe('failure', () => {
    test.beforeEach(async ({ page }) => {
        await pretendRealGpu(page);
    });

    // Решта сторінки жива: клієнтський перехід за посиланням шапки працює.
    async function expectPageAlive(page: Page) {
        await expect(page.getByRole('heading', { name: 'Something went wrong' })).toHaveCount(0);
        await page.getByRole('link', { name: 'Filmoteka' }).first().click();
        await expect(page).toHaveURL('/');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    test('the 3D code does not load', async ({ page }) => {
        await page.route(/HelloPosterScene/, route => route.abort());

        const failed = page.waitForEvent('requestfailed', { predicate: request => CODE_3D.test(request.url()), ...SLOW });

        await page.goto(SCENE);
        await failed;

        await expectFlat(page);
        await expectPageAlive(page);
    });

    test('the texture does not load', async ({ page }) => {
        await page.route(TEXTURE, route => route.abort());

        const failed = page.waitForEvent('requestfailed', { predicate: request => TEXTURE.test(request.url()), ...SLOW });

        await page.goto(SCENE);
        await failed;

        await expectFlat(page);
        await expectPageAlive(page);
    });

    test('the graphics context is lost', async ({ page }) => {
        await page.goto(SCENE);
        await expectScene(page);

        await place(page).canvas.evaluate((canvas: HTMLCanvasElement) => {
            canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext();
        });

        await expectFlat(page);
        await expectPageAlive(page);
    });
});

test.describe('motion', () => {
    test.beforeEach(async ({ page }) => {
        await pretendRealGpu(page);
    });

    test('stops off screen and goes on from the same pose', async ({ page }) => {
        await page.goto(SCENE);
        await expectScene(page);
        await expectFramesRunning(page);
        // Далеко від початкових −16°: стрибок на початок було б видно.
        await expect.poll(async () => (await probe(page)).angles.at(-1), SLOW).toBeGreaterThan(0);

        await page.evaluate(() => {
            window.scrollTo({ top: 900, behavior: 'instant' });
        });
        await expect(place(page).root).not.toBeInViewport();
        await expectFramesStopped(page);

        const { angles } = await probe(page);

        await page.evaluate(() => {
            window.scrollTo({ top: 0, behavior: 'instant' });
        });
        await expectFramesRunning(page);

        const next = (await probe(page)).angles[ angles.length ]!;

        // Найбільша швидкість — 12.6° за секунду, кадр процесором — до 0.2 s.
        expect(Math.abs(next - angles.at(-1)!)).toBeLessThan(4);
    });

    test('reduced motion: shown, but still', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(SCENE);
        await expectScene(page);
        await expectFramesStopped(page);

        expect(new Set((await probe(page)).angles.map(angle => angle.toFixed(3))).size).toBe(1);
    });

    test('reduced motion turned on while the page is open', async ({ page }) => {
        await page.goto(SCENE);
        await expectScene(page);
        await expectFramesRunning(page);

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expectFramesStopped(page);

        await expect(place(page).canvas).toBeVisible();
    });
});
