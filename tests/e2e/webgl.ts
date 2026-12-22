import { type Page, expect } from '@playwright/test';

// Помічники для сторінок із 3D-сценами (r3f-foundation, D10): стежать за WebGL,
// видають процесорний рендер Chromium за відеокарту й подають картинки TMDB.

export const CODE_3D = /\/deps\/(three|@react-three|react-three)|HelloPosterScene|PosterRingScene|CareerMapScene|LostReelScene|rapier/;
export const TEXTURE = /image\.tmdb\.org.*\?texture$/;
// Код 3D у dev — кілька мегабайтів без мініфікації, малює його процесор.
export const SLOW = { timeout: 20_000 };

type Probe = {
    // Скільки разів сторінка просила контекст WebGL 2.
    contexts: number,
    draws: number,
    // Кути постера (градуси) — з матриць, які three.js віддає відеокарті.
    angles: number[],
    // Де меш востаннє намальовано, у координатах камери. Ключ — `faceKey`.
    places: Record<string, [ number, number, number ]>
};

// Наскільки меш повернутий до камери. Обертання в площині екрана цього не міняє,
// тож постери сцени 404 упізнаємо за цим числом.
export const faceKey = (cosine: number) => cosine.toFixed(3);

declare global {
    interface Window {
        probe: Probe
    }
}

export async function watchWebgl(page: Page) {
    await page.addInitScript(() => {
        const probe: Probe = { contexts: 0, draws: 0, angles: [], places: {} };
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
                probe.places[ matrix[ 10 ]!.toFixed(3) ] = [ matrix[ 12 ]!, matrix[ 13 ]!, matrix[ 14 ]! ];
            }

            return Reflect.apply(uniformMatrix4fv, this, args);
        } as typeof uniformMatrix4fv;
    });
}

export async function pretendRealGpu(page: Page) {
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
export async function servePosters(page: Page) {
    await page.route('https://image.tmdb.org/**', route => {
        const origin = route.request().headers().origin;

        return route.fulfill({
            path: 'public/apple-touch-icon.png',
            headers: origin ? { 'Access-Control-Allow-Origin': '*' } : {}
        });
    });
}

export function requestsOf(page: Page, pattern: RegExp) {
    const urls: string[] = [];

    page.on('request', request => {
        if (pattern.test(request.url())) {
            urls.push(request.url());
        }
    });

    return urls;
}

export const probe = (page: Page) => page.evaluate(() => window.probe);

export async function expectFramesStopped(page: Page) {
    await expect.poll(async () => {
        const before = (await probe(page)).draws;

        await page.waitForTimeout(500);

        return (await probe(page)).draws - before;
    }, SLOW).toBe(0);
}

export async function expectFramesRunning(page: Page) {
    const before = (await probe(page)).draws;

    await expect.poll(async () => (await probe(page)).draws, SLOW).toBeGreaterThan(before + 12);
}
