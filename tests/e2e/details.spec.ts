import { type Page, expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

import { REVIEWS_FAIL_ID } from './tmdb-mock/scenarios.ts';

// Сторінки фільму й серіалу (page-movie-tv-details, D16): specs/media-details-page
// і ui-kit «Expandable text», «Section tabs», «Video previews and player»,
// «Person rows», «Card row».
//
// Перед клієнтською навігацією й кліками, яким потрібен JS, — `networkidle`:
// клік до гідратації дав би звичайний перехід браузера чи нічого.
//
// Дані — мок TMDB на фікстурах (playwright.config.ts). Якщо Playwright узяв
// уже запущений `yarn dev`, той ходить у справжній TMDB — і числа не збіжуться.

// Перші 60 знаків першого відгуку 550 — без символів, які HTML екранує.
const firstReview = (readFixture('movie-550-reviews.en.json') as { results: { content: string }[] }).results[ 0 ]!.content.slice(0, 60);

function main(page: Page) {
    return page.getByRole('main');
}

function isDesktop(page: Page) {
    return (page.viewportSize()?.width ?? 0) >= 768;
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

function headings(page: Page) {
    return main(page).getByRole('heading', { level: 2 });
}

// Плеєр YouTube у модалці — зовнішній iframe: у тестах він нікуди не ходить.
async function blockYouTube(page: Page) {
    await page.route(/youtube(-nocookie)?\.com/, async route => {
        await route.fulfill({ status: 204, body: '' });
    });
}

test.describe('addresses and document', () => {
    test('movie page', async ({ page }) => {
        const response = await page.goto('/movies/550');

        expect(response?.status()).toBe(200);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Fight Club');
        await expect(page).toHaveTitle('Fight Club | Filmoteka');
    });

    // Мову `head` бере з контексту запиту — тому uk перевіряється й тут.
    test('Ukrainian title', async ({ page }) => {
        await page.goto('/uk/movies/550');

        await expect(page).toHaveTitle('Бійцівський клуб | Фільмотека');
    });

    for (const path of [ '/movies/abc', '/movies/0', '/movies/0550', '/movies/999999999', '/tv-shows/abc', '/tv-shows/999999999' ]) {
        test(`${ path } is not found`, async ({ page }) => {
            const response = await page.goto(path);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    for (const link of [ 'Invalid movie id', 'Missing TV show' ]) {
        test(`client-side: "${ link }" shows not found`, async ({ page }) => {
            await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
            await page.getByRole('link', { name: link }).click();

            await expectNotFound(page);
        });
    }
});

test.describe('content', () => {
    test('en movie: h1, sections in order, facts', async ({ page }) => {
        await page.goto('/movies/550');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Fight Club');
        await expect(headings(page)).toHaveText([
            'Overview', 'Cast', 'Crew', 'Videos', 'Production companies', 'Recommendations', 'Reviews', 'Trending today'
        ]);
        await expect(main(page).getByRole('term')).toHaveText([
            'Release', 'Original language', 'Budget', 'Revenue', 'Spoken languages', 'Countries', 'WebSite'
        ]);
        await expect(main(page).getByRole('definition')).toHaveText([
            'October 15, 1999', 'English', '$63,000,000', '$100,853,753', 'English', 'Germany • United States',
            'https://www.20thcenturystudios.com/movies/fight-club'
        ]);
    });

    test('uk movie: h1 and sections in Ukrainian', async ({ page }) => {
        await page.goto('/uk/movies/550');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Бійцівський клуб');
        await expect(headings(page)).toHaveText([
            'Огляд', 'Акторський склад', 'Знімальна група', 'Відео', 'Продакшн-компанії', 'Рекомендації', 'Відгуки', 'У тренді сьогодні'
        ]);
        await expect(main(page).getByRole('term').first()).toHaveText('Дата виходу');
    });

    test('en TV show: h1, sections in order, Specials last', async ({ page }) => {
        await page.goto('/tv-shows/1396');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Breaking Bad');
        await expect(page).toHaveTitle('Breaking Bad | Filmoteka');
        await expect(headings(page)).toHaveText([
            'Overview', 'Seasons', 'Cast', 'Crew', 'Videos', 'Networks', 'Production companies', 'Recommendations', 'Reviews', 'Trending today'
        ]);

        const seasons = page.getByRole('region', { name: 'Seasons' }).getByRole('link');

        await expect(seasons).toHaveCount(6);
        await expect(seasons.first()).toContainText('Season 1');
        await expect(seasons.last()).toContainText('Specials');
    });

    test('uk TV show: h1 and title', async ({ page }) => {
        await page.goto('/uk/tv-shows/1396');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Пуститися берега');
        await expect(page).toHaveTitle('Пуститися берега | Фільмотека');
        await expect(page.getByRole('region', { name: 'Сезони' }).getByRole('link').last()).toContainText('Спеціальне');
    });
});

// spec «Details render on the server», «Reviews failure» (D2): відгуки — у
// HTML від сервера; їхня помилка не ламає сторінку; документ кешується CDN
// за найкоротшим класом (тренди — `list`, година).
test.describe('reviews on the server', () => {
    test('the HTML already has the reviews', async ({ request }) => {
        const response = await request.get('/movies/550');
        const html = await response.text();

        expect(response.status()).toBe(200);
        expect(html).toMatch(/<h2[^>]*>Reviews<\/h2>/);
        expect(html).toContain(firstReview);
    });

    // spec «Reviews», «Emphasis instead of markup» (баг 5.6). Розмітки автора
    // немає ні в тексті (`&lt;em`), ні в даних гідратації (`\x3Cem`).
    for (const path of [ '/movies/550', '/uk/movies/550' ]) {
        test(`${ path }: emphasis of the authors, no markup in the HTML`, async ({ page, request }) => {
            const html = await (await request.get(path)).text();

            expect(html).toContain('Finding enlightenment thru');
            expect(html).not.toMatch(/(?:&lt;|\\x3C|\\u003C)\/?em/i);
            expect(html).not.toContain('**Finding');

            await page.goto(path);

            const reviews = main(page).getByRole('article');
            const title = reviews.filter({ hasText: 'Wuchak' }).getByRole('strong');

            await expect(reviews.filter({ hasText: 'r96sk' }).getByRole('emphasis')).toHaveText('\'Fight Club\'');
            await expect(title).toHaveText('Finding enlightenment thru beating each other to a pulp');
            await expect(title).toHaveCSS('font-weight', '700');
            await expect(title.getByRole('emphasis')).toHaveCSS('font-style', 'italic');
        });
    }

    test('reviews fail — the page is still there, without Reviews and its tab', async ({ request }) => {
        const response = await request.get(`/movies/${ REVIEWS_FAIL_ID }`);
        const html = await response.text();

        expect(response.status()).toBe(200);
        expect(html).toMatch(/<h1[^>]*>Fight Club<\/h1>/);
        expect(html).not.toMatch(/<h2[^>]*>Reviews<\/h2>/);
        expect(html).not.toContain('href="#reviews"');
    });

    test('the document is cached on the CDN for at most an hour', async ({ request }) => {
        const response = await request.get('/movies/550');
        const maxAge = Number(/s-maxage=(\d+)/.exec(response.headers()[ 'netlify-cdn-cache-control' ] ?? '')?.[ 1 ]);

        expect(maxAge).toBeGreaterThan(0);
        expect(maxAge).toBeLessThanOrEqual(3600);
    });
});

test.describe('desktop 1440', () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test.skip(({ isMobile }) => isMobile, 'desktop layout only');

    test('tabs stick under the header; "Crew" scrolls to the section below the tabs', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const tabs = page.getByRole('navigation', { name: 'Sections' });

        await page.mouse.wheel(0, 2000);
        await expect.poll(async () => Math.round((await tabs.boundingBox())?.y ?? -1)).toBe(60);

        await tabs.getByRole('link', { name: /^Crew/ }).click();
        await expect(page).toHaveURL(/#crew$/);

        const crew = page.getByRole('heading', { level: 2, name: 'Crew' });

        await expect(crew).toBeInViewport();
        await expect.poll(async () => {
            const [ tabsBox, crewBox ] = await Promise.all([ tabs.boundingBox(), crew.boundingBox() ]);

            return (crewBox?.y ?? 0) >= (tabsBox?.y ?? 0) + (tabsBox?.height ?? 0);
        }).toBe(true);
    });

    test('Cast shows 8 tiles in the row; video previews are a quarter of the row', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        // Скільки плиток ряду цілком у його видимій частині.
        const visibleIn = (id: string) => page.evaluate(section => {
            const list = document.querySelector(`#${ section } ul`);
            const box = list?.getBoundingClientRect();

            return [ ...list?.querySelectorAll(':scope > li') ?? [] ].filter(item => {
                const rect = item.getBoundingClientRect();

                return box && rect.left >= box.left - 1 && rect.right <= box.right + 1;
            }).length;
        }, id);

        expect(await visibleIn('cast')).toBe(8);

        const previews = page.getByRole('region', { name: 'Videos' }).getByRole('listitem');

        await expect(previews).toHaveCount(3);

        const width = (await previews.first().boundingBox())?.width ?? 0;

        expect(width).toBeGreaterThan(290);
        expect(width).toBeLessThan(310);
    });
});

test.describe('video modal', () => {
    test('"Watch trailer" opens the first video; Next — the second; Esc closes and gives focus back', async ({ page }) => {
        await blockYouTube(page);
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const trailer = page.getByRole('link', { name: 'Watch trailer' });

        // З клавіатури: Safari не фокусує посилання на клік мишею, тож
        // повертати фокус там нема куди — і так само поводиться його платформа.
        await trailer.focus();
        await page.keyboard.press('Enter');

        const dialog = page.getByRole('dialog');

        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText('1 / 3');
        await expect(dialog.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com/);

        await dialog.getByRole('button', { name: 'Next video' }).click();
        await expect(dialog).toContainText('2 / 3');

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page.locator('iframe')).toHaveCount(0);
        await expect(trailer).toBeFocused();
    });

    test('a click outside the window closes it', async ({ page }) => {
        await blockYouTube(page);
        await page.goto('/movies/550', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'Watch trailer' }).click();

        const dialog = page.getByRole('dialog');

        await expect(dialog).toBeVisible();
        await page.mouse.click(10, 10);
        await expect(dialog).toBeHidden();
    });

    test('mobile: the modal is a bottom sheet', async ({ page }) => {
        test.skip(isDesktop(page), 'mobile layout only');
        await blockYouTube(page);
        await page.goto('/movies/550', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'Watch trailer' }).click();

        const box = await page.getByRole('dialog').boundingBox();
        const viewport = page.viewportSize()!;

        expect(Math.round(box!.width)).toBe(viewport.width);
        expect(Math.round(box!.y + box!.height)).toBe(viewport.height);
    });
});

test.describe('organization popup', () => {
    test('"About Regency Enterprises" shows its data; Esc closes and gives focus back', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const button = page.getByRole('button', { name: 'About Regency Enterprises' });

        // З клавіатури — як у модалці вище.
        await button.focus();
        await page.keyboard.press('Enter');

        const popup = page.getByRole('dialog', { name: 'About Regency Enterprises' });

        await expect(popup).toBeVisible();
        await expect(popup.getByRole('link', { name: 'http://www.newregency.com/' })).toBeVisible();
        await expect(popup).toContainText('West Hollywood, California, USA');

        await page.keyboard.press('Escape');
        await expect(popup).toBeHidden();
        await expect(button).toBeFocused();
    });
});

// Crew фікстури `/movies/550`: 11 відділів. Згорнутий — чотири по щонайбільше три людини.
const CREW_FOLDED = 11;
const CREW_TOTAL = 187;

test.describe('crew', () => {
    test('folded to three rows of people (from md the first row of departments, on mobile three in a row); one "Show more" opens everything', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const crew = page.getByRole('region', { name: 'Crew' });
        // `locator('li')`, а не `getByRole('listitem')`: роль не бачить схованих.
        const people = crew.locator('li');
        const columns = await crew.locator('[data-collapsible]').evaluate(grid => {
            return getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        });
        // Від md — перший ряд відділів, по три в кожному; mobile (одна колонка) —
        // троє підряд, хоч з кількох відділів.
        const [ folded, headings ] = await crew.locator('[data-collapsible] > div').evaluateAll((departments, columns) => {
            const sizes = departments.map(department => department.querySelectorAll('li').length);

            if (columns === 1) {
                const starts = sizes.map((_, index) => sizes.slice(0, index).reduce((sum, size) => sum + size, 0));

                return [ Math.min(sizes.reduce((sum, size) => sum + size, 0), 3), starts.filter(start => start < 3).length ];
            }

            return [ sizes.slice(0, columns).reduce((sum, size) => sum + Math.min(size, 3), 0), Math.min(columns, sizes.length) ];
        }, columns);

        await expect(crew.getByRole('heading', { level: 3 }).filter({ visible: true })).toHaveCount(headings);
        await expect(people.filter({ visible: true })).toHaveCount(folded);
        await expect(crew.getByRole('button')).toHaveCount(1);

        await crew.getByRole('button', { name: 'Show more' }).click();
        await expect(people.filter({ visible: true })).toHaveCount(CREW_TOTAL);

        await crew.getByRole('button', { name: 'Show less' }).click();
        await expect(people.filter({ visible: true })).toHaveCount(folded);
    });

    // gallery-viewer-and-crew, D6: схованих людей у документі немає.
    test('the folded people are not in the document: 11 links → 187 → 11, without a request', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const crew = page.getByRole('region', { name: 'Crew' });
        const links = crew.locator('a[href*="/people/"]');
        const button = crew.locator('button');
        const serverFns: string[] = [];

        page.on('request', request => {
            if (request.url().includes('/_serverFn/')) {
                serverFns.push(request.url());
            }
        });

        await expect(links).toHaveCount(CREW_FOLDED);

        // З клавіатури: WebKit не ставить фокус на кнопку кліком миші.
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(links).toHaveCount(CREW_TOTAL);
        await expect(button).toHaveText('Show less');

        await page.keyboard.press('Enter');
        await expect(links).toHaveCount(CREW_FOLDED);
        await expect(button).toBeFocused();
        expect(serverFns).toEqual([]);
    });
});

test.describe('load more', () => {
    test('recommendations: 20 → 40', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const section = page.getByRole('region', { name: 'Recommendations' });

        await expect(section.getByRole('link')).toHaveCount(20);
        await section.getByRole('button', { name: 'Load more' }).click();
        await expect(section.getByRole('link')).toHaveCount(40);
    });

    test('reviews: 6 → 12 → 14, then no button', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const section = page.getByRole('region', { name: 'Reviews' });
        const more = section.getByRole('button', { name: 'Load more' });

        await expect(section.getByRole('article')).toHaveCount(6);
        await more.click();
        await expect(section.getByRole('article')).toHaveCount(12);
        await more.click();
        await expect(section.getByRole('article')).toHaveCount(14);
        await expect(more).toHaveCount(0);
    });
});

test.describe('links', () => {
    // Тренди сторінки й `/trending?type=movie` — один запис кешу (D12).
    test('"All trending movies today" opens /trending?type=movie without a request', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const serverFns: string[] = [];

        page.on('request', request => {
            if (request.url().includes('/_serverFn/')) {
                serverFns.push(request.url());
            }
        });
        await page.getByRole('link', { name: 'All trending movies today' }).click();

        await expect(page).toHaveURL(/\/trending\?type=movie$/);
        await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
        expect(serverFns).toEqual([]);
    });

    test('"Similar movies", a Cast tile, a season card lead to their pages', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        await expect(page.getByRole('link', { name: 'Similar movies' })).toHaveAttribute('href', '/movies/550/similar');
        await expect(page.getByRole('region', { name: 'Cast' }).getByRole('link').first()).toHaveAttribute('href', '/people/819');

        await page.goto('/tv-shows/1396', { waitUntil: 'networkidle' });
        await page.getByRole('region', { name: 'Seasons' }).getByRole('link', { name: /^Season 1/ }).click();
        await expect(page).toHaveURL(/\/tv-shows\/1396\/season\/1$/);
    });
});

test.describe('mobile 390', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('tabs scroll sideways; Cast tiles are 128 wide', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const list = page.getByRole('navigation', { name: 'Sections' }).getByRole('list');

        expect(await list.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
        expect(Math.round((await page.getByRole('region', { name: 'Cast' }).getByRole('listitem').first().boundingBox())!.width)).toBe(128);
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the full overview and crew, six reviews, previews link to YouTube, no "Load more", "Show more" and "i"', async ({ page }) => {
        await page.goto('/movies/550');

        // Опис і відгуки — уся `ExpandableText` сторінки без обрізання.
        const clamps = await page.locator('[data-expandable]').evaluateAll(elements => {
            return elements.map(element => getComputedStyle(element).webkitLineClamp);
        });

        expect(clamps.length).toBeGreaterThan(6);
        expect(clamps.every(clamp => clamp === 'none')).toBe(true);
        await expect(page.getByRole('region', { name: 'Reviews' }).getByRole('article')).toHaveCount(6);
        await expect(page.getByRole('region', { name: 'Videos' }).getByRole('link').first())
            .toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch\?v=/);
        await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Show more' })).toHaveCount(0);

        const crew = page.getByRole('region', { name: 'Crew' }).locator('li');

        await expect(crew).toHaveCount(CREW_TOTAL);
        await expect(crew.filter({ visible: true })).toHaveCount(CREW_TOTAL);
        await expect(page.getByRole('region', { name: 'Crew' }).getByRole('heading', { level: 3 })).toHaveCount(11);
        await expect(page.getByRole('button', { name: /^About / })).toHaveCount(0);
    });
});

test('reduced motion: the hero poster does not tilt', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/movies/550');

    const poster = page.locator('.animate-tilt').first();

    expect(await poster.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});
