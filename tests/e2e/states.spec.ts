import { type Page, type Route, expect, test } from '@playwright/test';

// Сценарії specs/app-shell «Loading page», «Not-found page», «Error page»
// (задача 7.1). Збої й затримки даних — перехопленням `_serverFn`: так дані
// ходять при клієнтській навігації (SSR чекає loader'и на сервері).
//
// Перед клієнтською навігацією — `networkidle`: клік до гідратації дав би
// звичайний перехід браузера і SSR замість стану роутера.

const SERVER_FN = '**/_serverFn/**';

function delay(ms: number) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

// `_serverFn` відповідає 500, поки `failing.on`. Клієнт робить один повтор
// (`shouldRetry` у router.tsx), тож збій — це дві відповіді 500 поспіль.
async function failServerFns(page: Page) {
    const state = { on: true, requests: 0 };

    await page.route(SERVER_FN, async (route: Route) => {
        state.requests += 1;

        if (state.on) {
            await route.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error: TMDB is down' });
        } else {
            await route.continue();
        }
    });

    return state;
}

test.describe('not-found page', () => {
    test('unknown address: 404 with texts and a way home', async ({ page }) => {
        const response = await page.goto('/this-page-does-not-exist');

        expect(response?.status()).toBe(404);

        const main = page.getByRole('main');

        await expect(main.getByText('ERROR', { exact: true })).toBeVisible();
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('404');
        await expect(main.getByText('Sorry, we could not find this page.')).toBeVisible();
        await expect(main.getByText('But don’t worry, you can find plenty of other things on the home page.')).toBeVisible();
        await expect(main.getByRole('link', { name: 'Back to home page' })).toHaveAttribute('href', '/');
    });

    test('in Ukrainian', async ({ page }) => {
        const response = await page.goto('/uk/this-page-does-not-exist');

        expect(response?.status()).toBe(404);

        const main = page.getByRole('main');

        await expect(main.getByText('ПОМИЛКА', { exact: true })).toBeVisible();
        await expect(main.getByText('На жаль, ми не змогли знайти цю сторінку.')).toBeVisible();
        await expect(main.getByRole('link', { name: 'Назад на головну сторінку' })).toHaveAttribute('href', '/uk');
        await expect(main).not.toContainText(/[a-z]{3,}/i);
    });

    test('a resource missing in TMDB during client navigation is not found, not an error', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.getByRole('main').getByRole('link', { name: 'Missing movie' }).click();

        await expect(page).toHaveURL(/\/e2e-missing$/);
        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('404');
        await expect(page.getByText('Something went wrong')).toHaveCount(0);
    });

    test('the decor stands still with reduced motion', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/this-page-does-not-exist');

        const decor = page.getByTestId('reel-backdrop');

        await expect(decor).toHaveAttribute('aria-hidden', 'true');

        const animations = await decor.evaluate(element => (
            [ element, ...element.querySelectorAll('*') ].map(node => getComputedStyle(node).animationName)
        ));

        expect(new Set(animations)).toEqual(new Set([ 'none' ]));
    });

    test('the decor moves without reduced motion', async ({ page }) => {
        await page.goto('/this-page-does-not-exist');

        const animations = await page.getByTestId('reel-backdrop').evaluate(element => (
            [ ...element.querySelectorAll('*') ].map(node => getComputedStyle(node).animationName)
        ));

        expect(animations.filter(name => name !== 'none').length).toBeGreaterThan(0);
    });
});

test.describe('error page', () => {
    test('a data failure shows the error page without technical details', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await failServerFns(page);
        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();

        const main = page.getByRole('main');

        await expect(main.getByRole('heading', { level: 1 })).toHaveText('Something went wrong', { timeout: 10_000 });
        await expect(main.getByRole('alert')).toContainText('ERROR');
        await expect(main.getByText('An unexpected error occurred.')).toBeVisible();
        await expect(main.getByRole('button', { name: 'Try again' })).toBeVisible();
        await expect(main.getByRole('link', { name: 'Back to home page' })).toHaveAttribute('href', '/');
        await expect(main).not.toContainText(/500|Internal|TMDB is down|stack/i);
    });

    test('Try again refetches the data and shows the page', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });

        const failing = await failServerFns(page);

        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Something went wrong', { timeout: 10_000 });

        failing.on = false;

        const before = failing.requests;

        await page.getByRole('button', { name: 'Try again' }).click();

        await expect(page.getByTestId('popular-movies')).toBeVisible({ timeout: 10_000 });
        expect(failing.requests).toBeGreaterThan(before);
        await expect(page.getByText('Something went wrong')).toHaveCount(0);
    });

    test('in Ukrainian', async ({ page }) => {
        await page.goto('/uk/e2e-titled', { waitUntil: 'networkidle' });
        await failServerFns(page);
        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();

        const main = page.getByRole('main');

        await expect(main.getByRole('heading', { level: 1 })).toHaveText('Щось пішло не так', { timeout: 10_000 });
        await expect(main.getByText('ПОМИЛКА', { exact: true })).toBeVisible();
        await expect(main.getByRole('button', { name: 'Спробуйте ще раз' })).toBeVisible();
        await expect(main.getByRole('link', { name: 'Назад на головну сторінку' })).toHaveAttribute('href', '/uk');
    });
});

test.describe('loading page', () => {
    for (const [ start, status ] of [ [ '/e2e-titled', 'Loading…' ], [ '/uk/e2e-titled', 'Завантаження…' ] ] as const) {
        test(`a slow navigation from ${ start } shows «${ status }» and a skeleton`, async ({ page }) => {
            await page.goto(start, { waitUntil: 'networkidle' });
            await page.route(SERVER_FN, async route => {
                await delay(2000);
                await route.continue();
            });
            await page.getByRole('main').getByRole('link', { name: 'Home' }).click();

            await expect(page.getByRole('main').getByRole('status')).toHaveText(status);
            await expect(page.getByTestId('card-grid-skeleton').locator('li')).toHaveCount(5);
            await expect(page.getByRole('banner')).toBeVisible();
            await expect(page.getByRole('contentinfo')).toBeVisible();

            await expect(page.getByTestId('popular-movies')).toBeVisible({ timeout: 10_000 });
            await expect(page.getByRole('main').getByRole('status')).toHaveCount(0);
        });
    }
});
