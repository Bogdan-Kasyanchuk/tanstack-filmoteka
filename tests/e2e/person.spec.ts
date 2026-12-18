import { type Page, expect, test } from '@playwright/test';

import { PERSON_SIX_PHOTOS_ID, PERSON_SIX_PHOTOS_NAME } from './tmdb-mock/scenarios.ts';

// Сторінка людини (page-person, D9): specs/person-page.
//
// Перед клієнтською навігацією й кліками, яким потрібен JS, — `networkidle`:
// клік до гідратації дав би звичайний перехід браузера чи нічого.
//
// Дані — мок TMDB на фікстурах (playwright.config.ts): Michael Fassbender, 86
// ролей, 15 записів Production, 21 фото. Якщо Playwright узяв уже запущений
// `yarn dev`, той ходить у справжній TMDB — і числа не збіжуться.
//
// Геометрію кільця e2e не перевіряє: Playwright WebKit на macOS не рендерить
// `preserve-3d`.

const PERSON = '/people/17288';

function main(page: Page) {
    return page.getByRole('main');
}

function department(page: Page, name: string) {
    return main(page).getByRole('list', { name: new RegExp(`^${ name }`) });
}

function gallery(page: Page) {
    return main(page).getByRole('region', { name: 'Photo gallery' });
}

function counter(page: Page) {
    return gallery(page).getByRole('group', { name: 'Photo gallery carousel' });
}

// Кнопка розгортання свого відділу — за `aria-controls`: підпис у всіх один.
async function toggle(page: Page, name: string) {
    return main(page).locator(`[aria-controls="${ await department(page, name).getAttribute('id') }"]`);
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

// Назви server fn, викликаних після запуску: у dev id функції — base64 JSON
// `{ file, export }`.
function recordServerFns(page: Page) {
    const names: string[] = [];

    page.on('request', request => {
        const match = /\/_serverFn\/([^?/]+)/.exec(request.url());

        if (!match) {
            return;
        }

        try {
            names.push((JSON.parse(Buffer.from(match[ 1 ]!, 'base64url').toString('utf8')) as { export: string }).export);
        } catch {
            names.push(match[ 1 ]!);
        }
    });

    return names;
}

test.describe('document and addresses', () => {
    test('English page: title, h1, badges, crumbs and social links', async ({ page }) => {
        const response = await page.goto(PERSON);

        expect(response?.status()).toBe(200);
        await expect(page).toHaveTitle('Michael Fassbender | Filmoteka');
        await expect(page.locator('meta[name="description"]'))
            .toHaveAttribute('content', 'Detailed information about Michael Fassbender. Photo gallery, filmography.');
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Michael Fassbender');
        await expect(main(page).getByText('Acting', { exact: true }).first()).toBeVisible();
        await expect(main(page).getByText('18+')).toHaveCount(0);
        await expect(main(page).getByRole('link', { name: 'IMDb' })).toHaveAttribute('target', '_blank');
        await expect(main(page).getByRole('link', { name: 'Wikidata' })).toBeVisible();
        await expect(main(page).getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'People' }))
            .toHaveAttribute('href', '/people');
    });

    test('Ukrainian page: title, department, date and links', async ({ page }) => {
        const response = await page.goto(`/uk${ PERSON }`);

        expect(response?.status()).toBe(200);
        await expect(page).toHaveTitle('Майкл Фассбендер | Фільмотека');
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Майкл Фассбендер');
        await expect(main(page).getByRole('heading', { level: 3 })).toHaveText([ 'Акторська гра 86', 'Продюсування 15' ]);
        await expect(main(page).getByText('2 квітня 1977 р.')).toBeVisible();
        await expect(department(page, 'Акторська гра').getByRole('link').first()).toHaveAttribute('href', /^\/uk\/(movies|tv-shows)\/\d+$/);
    });

    test('sections in order', async ({ page }) => {
        await page.goto(PERSON);

        await expect(main(page).getByRole('heading', { level: 2 }))
            .toHaveText([ 'Biography', 'Filmography', 'Photo gallery', 'Trending today' ]);
    });

    test('facts: no Deathday and WebSite for a living person without a site', async ({ page }) => {
        await page.goto(PERSON);

        await expect(main(page).getByRole('term')).toHaveText([ 'Birthday', 'Place of birth', 'Also known as' ]);
        await expect(main(page).getByRole('definition')).toHaveText([
            'April 2, 1977',
            'Heidelberg, Baden-Württemberg, West Germany [now Germany]',
            'Michael John Edward Fassbender'
        ]);
    });

    // Найкоротший клас серед даних сторінки — тренди (`list`).
    test('the document is cached on the CDN for an hour', async ({ request }) => {
        const response = await request.get(PERSON);

        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=3600');
    });

    // Preload і `<img>` — той самий набір: інакше браузер узяв би два файли.
    test('the hero photo is preloaded', async ({ page }) => {
        await page.goto(PERSON);

        const srcSet = await main(page).locator('img[fetchpriority="high"]').getAttribute('srcset');

        expect(srcSet).not.toContain('original');
        await expect(page.locator('link[rel="preload"][as="image"]').first()).toHaveAttribute('imagesrcset', srcSet!);
    });

    for (const path of [ '/people/abc', '/people/0', '/people/017288', '/people/999999999' ]) {
        test(`${ path } is not found`, async ({ page }) => {
            const response = await page.goto(path);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    test('client-side: "Missing person" shows not found', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'Missing person' }).click();

        await expect(page).toHaveURL(/\/people\/999999999$/);
        await expectNotFound(page);
    });
});

test('on 390 the biography is cut to five lines and "Read more" opens it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PERSON, { waitUntil: 'networkidle' });

    const text = main(page).locator('[data-expandable]');

    await expect(text).toHaveCSS('-webkit-line-clamp', '5');
    await main(page).getByRole('button', { name: 'Read more' }).click();

    await expect(main(page).getByRole('button', { name: 'Read less' })).toBeVisible();
    expect(await text.evaluate(element => element.scrollHeight <= element.clientHeight)).toBe(true);
});

test.describe('filmography', () => {
    test('a movie role: the link, the character, the type and the year', async ({ page }) => {
        await page.goto(PERSON);

        const role = department(page, 'Acting').getByRole('link', { name: /^Black Bag / });

        await expect(role).toHaveAttribute('href', '/movies/1233575');
        await expect(role).toHaveAccessibleName('Black Bag as George Woodhouse Movie 2025');
    });

    test('"Show more" opens one department without a request and folds it back', async ({ page }) => {
        await page.goto(PERSON, { waitUntil: 'networkidle' });

        const acting = department(page, 'Acting').getByRole('listitem');
        const production = department(page, 'Production').getByRole('listitem');
        const button = await toggle(page, 'Acting');
        const serverFns = recordServerFns(page);

        await expect(main(page).getByRole('heading', { level: 3 })).toHaveText([ 'Acting 86', 'Production 15' ]);
        await expect(acting).toHaveCount(12);
        await expect(button).toHaveText('Show more');
        // З клавіатури: WebKit не ставить фокус на кнопку кліком миші.
        await button.focus();
        await page.keyboard.press('Enter');

        await expect(acting).toHaveCount(86);
        await expect(production).toHaveCount(12);
        await expect(button).toHaveText('Show less');
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(button).toBeFocused();
        expect(serverFns).toEqual([]);

        await page.keyboard.press('Enter');

        await expect(acting).toHaveCount(12);
        await expect(button).toHaveText('Show more');
        await expect(button).toBeFocused();
    });
});

test.describe('photo gallery', () => {
    test('21 photos: the arrows turn the ring and go round', async ({ page }) => {
        await page.goto(PERSON, { waitUntil: 'networkidle' });

        await expect(counter(page)).toHaveText(/1\s*\/\s*21/);
        await gallery(page).getByRole('button', { name: 'Next photo' }).click();
        await expect(counter(page)).toHaveText(/^2\s*\/\s*21/);
        await expect(gallery(page).locator('[aria-live="polite"]')).toHaveText('Photo 2 of 21');

        await gallery(page).getByRole('button', { name: 'Previous photo' }).click();
        await gallery(page).getByRole('button', { name: 'Previous photo' }).click();
        await expect(counter(page)).toHaveText(/^21\s*\/\s*21/);
    });

    test('six photos: the ring on 390 and 768, the row on 1024', async ({ page }) => {
        await page.goto(`/people/${ PERSON_SIX_PHOTOS_ID }`, { waitUntil: 'networkidle' });

        for (const width of [ 390, 768 ]) {
            await page.setViewportSize({ width, height: 900 });
            await expect(counter(page)).toHaveText(/^1\s*\/\s*6/);
            await expect(gallery(page).getByRole('img')).toHaveCount(0);
        }

        await page.setViewportSize({ width: 1024, height: 900 });
        await expect(counter(page)).toHaveCount(0);
        await expect(gallery(page).getByRole('img')).toHaveCount(6);
        await expect(gallery(page).getByRole('img', { name: `${ PERSON_SIX_PHOTOS_NAME }, photo 6` })).toBeVisible();

        // Усі шість — в одному ряду.
        const tops = await gallery(page).getByRole('listitem').evaluateAll(items => items.map(item => item.getBoundingClientRect().top));

        expect(new Set(tops).size).toBe(1);
    });

    test('hovering a photo shows its score and votes', async ({ page, isMobile }, testInfo) => {
        test.skip(isMobile || testInfo.project.name !== 'chromium', 'hover in 3D is checked in Chromium');
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(PERSON, { waitUntil: 'networkidle' });
        await gallery(page).scrollIntoViewIfNeeded();

        const photo = gallery(page).locator('[data-position="0"]');
        const votes = photo.getByText('6 votes').locator('..');

        await expect(votes).toHaveCSS('opacity', '0');

        const ring = (await gallery(page).locator('[data-photo-ring]').boundingBox())!;

        await page.mouse.move(ring.x + ring.width / 2, ring.y + 120);

        await expect(votes).toHaveCSS('opacity', '1');
        await expect(votes).toContainText('6.7');
    });
});

test.describe('trending people', () => {
    // Роут той самий, тож стан скидає лише `key` (D1).
    test('the next person starts folded and on the first photo', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 900 });
        await page.goto(PERSON, { waitUntil: 'networkidle' });
        await (await toggle(page, 'Acting')).click();
        await expect(department(page, 'Acting').getByRole('listitem')).toHaveCount(86);
        await gallery(page).getByRole('button', { name: 'Next photo' }).click();
        await expect(counter(page)).toHaveText(/^2\s*\/\s*21/);

        await main(page).getByRole('region', { name: 'Trending today' }).getByRole('link', { name: PERSON_SIX_PHOTOS_NAME }).click();

        await expect(page).toHaveURL(new RegExp(`/people/${ PERSON_SIX_PHOTOS_ID }$`));
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(PERSON_SIX_PHOTOS_NAME);
        await expect(department(page, 'Acting').getByRole('listitem')).toHaveCount(12);
        await expect(counter(page)).toHaveText(/^1\s*\/\s*6/);
    });

    test('"All trending people today" keeps the language and does not ask for the trends again', async ({ page }) => {
        await page.goto(`/uk${ PERSON }`, { waitUntil: 'networkidle' });

        const serverFns = recordServerFns(page);

        await main(page).getByRole('link', { name: 'Усі люди в тренді сьогодні' }).click();
        await expect(page).toHaveURL(/\/uk\/trending\?type=person$/);
        await expect(main(page).getByRole('link', { name: new RegExp(PERSON_SIX_PHOTOS_NAME) })).toBeVisible();
        await page.waitForLoadState('networkidle');

        expect(serverFns.filter(name => name.startsWith('getTrending'))).toEqual([]);
    });
});

test('reduced motion: the photo and the ring stand still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PERSON, { waitUntil: 'networkidle' });

    for (const selector of [ '.animate-tilt', '.animate-pan' ]) {
        await expect(main(page).locator(selector)).toHaveCSS('animation-name', 'none');
    }

    await expect(main(page).locator('[data-ring]')).toHaveCSS('transition-duration', '0s');
});

// spec «Person renders on the server and without JavaScript».
test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the whole biography and filmography, a grid of all photos, no useless buttons', async ({ page }) => {
        await page.goto(PERSON);

        await expect(main(page).locator('[data-expandable]')).toHaveCSS('-webkit-line-clamp', 'none');
        // Решта рядків — другим списком того самого відділу.
        await expect(department(page, 'Acting').getByRole('listitem')).toHaveCount(86);
        await expect(department(page, 'Production').getByRole('listitem')).toHaveCount(15);

        await expect(gallery(page).getByRole('img')).toHaveCount(21);
        await expect(gallery(page).locator('[data-photo-ring]')).toBeHidden();
        await expect(main(page).getByRole('button')).toHaveCount(0);
        await expect(main(page).locator('[data-slot="skeleton"], .animate-shimmer')).toHaveCount(0);
    });

    test('six photos are not shown twice', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await page.goto(`/people/${ PERSON_SIX_PHOTOS_ID }`);

        await expect(gallery(page).getByRole('img')).toHaveCount(6);
    });
});
