import { type Page, expect, test } from '@playwright/test';

// Нахил постера hero (зміна poster-tilt; spec ui-kit «Hero poster tilt»).
//
// Звіряються обчислені стилі, а не вигляд: WebKit із Playwright на macOS не
// рендерить `preserve-3d`. Датчик — синтетичні події; дозвіл iOS покриває
// `usePosterTilt.test.tsx`, справжні пристрої — перевірка вручну.

const MOVIE = '/movies/550';

function main(page: Page) {
    return page.getByRole('main');
}

function isDesktop(page: Page) {
    return (page.viewportSize()?.width ?? 0) >= 768;
}

type Pose = {
    // Вага похитування: 1 — похитується, 0 — стоїть під нахилом.
    sway: number,
    // Чи рівно стоїть шар похитування.
    swayStill: boolean,
    // Куди дивиться постер: `right` > 0 — праворуч, `down` > 0 — донизу.
    right: number,
    down: number
};

function pose(page: Page): Promise<Pose> {
    return main(page).locator('.poster-follow').evaluate(layer => {
        const element = layer.closest('.animate-tilt')!.parentElement!;
        const matrix = (selector: string) => new DOMMatrix(getComputedStyle(element.querySelector(selector)!).transform);
        const follow = matrix('.poster-follow');
        const sway = matrix('.animate-tilt');

        // Третій стовпчик — куди повернулась нормаль постера.
        return {
            sway: Number(getComputedStyle(element).getPropertyValue('--sway') || 1),
            swayStill: Math.abs(sway.m31) < 0.001 && Math.abs(sway.m32) < 0.001,
            right: Math.round(follow.m31 * 1000) / 1000,
            down: Math.round(follow.m32 * 1000) / 1000
        };
    });
}

async function expectSwaying(page: Page, timeout = 5000) {
    await expect.poll(async () => {
        const { sway, right, down } = await pose(page);

        return { sway, right: Math.abs(right), down: Math.abs(down) };
    }, { timeout }).toEqual({ sway: 1, right: 0, down: 0 });
    await expect(main(page).locator('.animate-tilt')).toHaveCSS('animation-name', 'tilt');
}

async function expectTilted(page: Page, side: 'left' | 'right') {
    await expect.poll(async () => {
        const { sway, swayStill, right } = await pose(page);

        return { sway, swayStill, side: right > 0.05 ? 'right' : right < -0.05 ? 'left' : 'none' };
    }).toEqual({ sway: 0, swayStill: true, side });
}

test.describe('cursor', () => {
    test('over the title turns the poster right, below the hero it sways again', async ({ page }) => {
        test.skip(!isDesktop(page), 'cursor only');
        await page.goto(MOVIE, { waitUntil: 'networkidle' });
        await expectSwaying(page);

        await main(page).getByRole('heading', { level: 1 }).hover();
        await expectTilted(page, 'right');

        await main(page).getByRole('heading', { level: 2 }).first().hover();
        await expectSwaying(page);
    });

    // Поза до й після події — в одному завданні браузера, тож перехід ще на
    // нулі, і результат не залежить від частоти кадрів. Фаза анімації — крайня:
    // там похитування найбільше, і стрибок був би 16°.
    test('entering and leaving the hero start from the pose the poster is in', async ({ page }) => {
        test.skip(!isDesktop(page), 'cursor only');
        await page.goto(MOVIE, { waitUntil: 'networkidle' });

        const jump = (type: 'pointermove' | 'pointerleave') => main(page).locator('.poster-follow').evaluate((layer, name) => {
            const outer = layer.closest('.animate-tilt')!;
            const normal = () => {
                const matrix = new DOMMatrix(getComputedStyle(outer).transform).multiply(new DOMMatrix(getComputedStyle(layer).transform));

                return [ matrix.m31, matrix.m32 ].map(value => Math.asin(value) * 180 / Math.PI);
            };

            const sway = outer.getAnimations()[ 0 ]!;

            sway.pause();
            sway.currentTime = 0;

            const before = normal();

            layer.closest('[data-tilt-area]')!.dispatchEvent(new PointerEvent(name, { pointerType: 'mouse', clientX: 1200, clientY: 300 }));

            const after = normal();

            return Math.max(...after.map((value, axis) => Math.abs(value - before[ axis ]!)));
        }, type);

        expect(await jump('pointermove')).toBeLessThan(0.5);
        await expectTilted(page, 'right');
        expect(await jump('pointerleave')).toBeLessThan(0.5);
        await expectSwaying(page);
    });

    for (const path of [ '/tv-shows/1396/season/1', '/people/17288' ]) {
        test(`the same poster on ${ path }`, async ({ page }) => {
            test.skip(!isDesktop(page), 'cursor only');
            await page.goto(path, { waitUntil: 'networkidle' });
            await main(page).getByRole('heading', { level: 1 }).hover();
            await expectTilted(page, 'right');
        });
    }

    test('reduced motion: the poster stands straight', async ({ page }) => {
        test.skip(!isDesktop(page), 'cursor only');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(MOVIE, { waitUntil: 'networkidle' });
        await main(page).getByRole('heading', { level: 1 }).hover();

        await expect(main(page).locator('.animate-tilt')).toHaveCSS('transform', 'none');
        expect(await pose(page)).toEqual({ sway: 1, swayStill: true, right: 0, down: 0 });
    });
});

test.describe('device tilt', () => {
    // Проєкт `mobile` звужує лише viewport: з десктопним `screen` емуляція
    // віддає альбомний кут 90°.
    test.use({ screen: { width: 390, height: 844 } });

    // Телефон у руці: beta 45, `gamma` — нахил убік.
    async function hold(page: Page, gamma: number) {
        await page.evaluate(value => {
            window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 45, gamma: value }));
        }, gamma);
    }

    test('left edge down — the poster turns left; held still — it sways again', async ({ page, context }) => {
        test.skip(isDesktop(page), 'sensor only');
        await context.grantPermissions([ 'accelerometer', 'gyroscope' ]);
        await page.goto(MOVIE, { waitUntil: 'networkidle' });

        await hold(page, 0);
        await expectSwaying(page);

        await hold(page, -25);
        await expectTilted(page, 'left');

        // 3 s спокою й перехід.
        await expectSwaying(page, 8000);

        // Нова нейтраль — там, де телефон завмер.
        await hold(page, -25);
        await expectSwaying(page);
        await hold(page, 0);
        await expectTilted(page, 'right');
    });

    test('reduced motion: the sensor is ignored', async ({ page, context }) => {
        test.skip(isDesktop(page), 'sensor only');
        await context.grantPermissions([ 'accelerometer', 'gyroscope' ]);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(MOVIE, { waitUntil: 'networkidle' });
        await hold(page, 0);
        await hold(page, -25);

        const { sway, right } = await pose(page);

        expect({ sway, right: Math.abs(right) }).toEqual({ sway: 1, right: 0 });
    });
});
