import { type Page, expect, test } from '@playwright/test';

// Сценарії specs/document-shell (крім секретів — вони в secrets.spec.ts).

const meta = (page: Page, selector: string) => page.locator(`head meta[${ selector }]`);

test.describe('server-rendered document (JS disabled)', () => {
    test.use({ javaScriptEnabled: false });

    test('home page is a complete SSR document', async ({ page }) => {
        const response = await page.goto('/');

        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(meta(page, 'charset')).toHaveAttribute('charset', /^utf-8$/i);
        await expect(meta(page, 'name="viewport"')).toHaveAttribute('content', 'width=device-width, initial-scale=1');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });
});

// Без JS обрізаний текст розгортається (page-movie-tv-details, D8): стиль у
// `<noscript>` в `<head>` кожного документа. Поведінку перевіряє details.spec.ts.
test('noscript style unclamps expandable text', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const head = html.slice(0, html.indexOf('</head>'));

    expect(head).toMatch(/<noscript><style>\[data-expandable\]\{[^<]*line-clamp:none[^<]*\}<\/style><\/noscript>/);
});

test.describe('title template', () => {
    test('page without its own title', async ({ page }) => {
        await page.goto('/');

        await expect(page).toHaveTitle('Filmoteka');
        await expect(page.locator('head title')).toHaveCount(1);
    });

    test('page with its own title overrides the root one', async ({ page, baseURL }) => {
        await page.goto('/e2e-titled');

        await expect(page).toHaveTitle('Movies | Filmoteka');
        await expect(page.locator('head title')).toHaveCount(1);
        await expect(meta(page, 'property="og:title"')).toHaveCount(1);
        await expect(meta(page, 'property="og:title"')).toHaveAttribute('content', 'Movies | Filmoteka');
        // Дочірній роут не задає og:image — лишається кореневий (design.md, D8).
        await expect(meta(page, 'property="og:image"')).toHaveCount(1);
        await expect(meta(page, 'property="og:image"')).toHaveAttribute('content', `${ baseURL }/og.jpg`);
    });

    // Назва сайту в документі — мовою сторінки, лого — ні (page-home, D11).
    test('Ukrainian site name', async ({ page }) => {
        await page.goto('/uk/movies?type=popular');

        await expect(page).toHaveTitle('Фільми: Популярні | Фільмотека');
        await expect(meta(page, 'property="og:title"')).toHaveCount(1);
        await expect(meta(page, 'property="og:title"')).toHaveAttribute('content', 'Фільми: Популярні | Фільмотека');
        await expect(meta(page, 'property="og:site_name"')).toHaveCount(1);
        await expect(meta(page, 'property="og:site_name"')).toHaveAttribute('content', 'Фільмотека');
        await expect(page.getByRole('banner').getByRole('link', { name: 'Filmoteka' })).toBeVisible();
    });
});

test.describe('closed from search indexing', () => {
    for (const path of [ '/', '/this-page-does-not-exist' ]) {
        test(`robots meta on ${ path }`, async ({ page }) => {
            await page.goto(path);

            await expect(meta(page, 'name="robots"')).toHaveCount(1);
            await expect(meta(page, 'name="robots"')).toHaveAttribute('content', 'noindex, nofollow');
        });
    }

    test('robots.txt disallows everything', async ({ request }) => {
        const response = await request.get('/robots.txt');
        const body = await response.text();

        expect(response.status()).toBe(200);
        expect(body).toMatch(/^User-agent: \*$/m);
        expect(body).toMatch(/^Disallow: \/$/m);
    });
});

test.describe('link preview', () => {
    test('default og:image and twitter card', async ({ page, baseURL }) => {
        await page.goto('/');

        await expect(meta(page, 'property="og:type"')).toHaveAttribute('content', 'website');
        await expect(meta(page, 'property="og:image"')).toHaveAttribute('content', `${ baseURL }/og.jpg`);
        await expect(meta(page, 'name="twitter:card"')).toHaveAttribute('content', 'summary_large_image');
    });

    test('og.jpg is a 1200×630 JPEG up to 200 KB', async ({ page }) => {
        const response = await page.request.get('/og.jpg');

        expect(response.status()).toBe(200);
        expect(response.headers()[ 'content-type' ]).toContain('image/jpeg');
        expect((await response.body()).length).toBeLessThanOrEqual(200 * 1024);

        await page.goto('/');

        expect(await page.evaluate(async () => {
            const image = new Image();

            image.src = '/og.jpg';
            await image.decode();

            return [ image.naturalWidth, image.naturalHeight ];
        })).toEqual([ 1200, 630 ]);
    });
});

test.describe('web app manifest and icons', () => {
    test('manifest is reachable and matches the theme', async ({ page }) => {
        await page.goto('/');

        const link = page.locator('head link[rel="manifest"]');

        await expect(link).toHaveCount(1);

        const href = await link.getAttribute('href');

        expect(href).toBeTruthy();

        const response = await page.request.get(href!);
        const manifest = await response.json();

        expect(response.status()).toBe(200);
        expect(manifest).toMatchObject({
            name: 'Filmoteka',
            short_name: 'Films',
            display: 'standalone',
            theme_color: '#0b0b0f',
            background_color: '#0b0b0f'
        });
        expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining([ '192x192', '512x512' ]));
    });

    for (const rel of [ 'icon', 'apple-touch-icon' ]) {
        test(`${ rel } link resolves`, async ({ page }) => {
            await page.goto('/');

            const link = page.locator(`head link[rel="${ rel }"]`);

            await expect(link).not.toHaveCount(0);

            const href = await link.first().getAttribute('href');

            expect(href).toBeTruthy();
            expect((await page.request.get(href!)).status()).toBe(200);
        });
    }
});

test.describe('theme and self-hosted fonts', () => {
    test('no requests to Google Fonts, body is Manrope', async ({ page }) => {
        const external: string[] = [];

        page.on('request', request => {
            if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) {
                external.push(request.url());
            }
        });

        await page.goto('/', { waitUntil: 'networkidle' });

        expect(external).toEqual([]);

        const body = await page.evaluate(() => {
            const style = getComputedStyle(document.body);

            return { font: style.fontFamily, background: style.backgroundColor, color: style.color };
        });

        expect(body.font).toMatch(/^"?Manrope/);
        expect(body.background).toBe('rgb(11, 11, 15)');
        expect(body.color).toBe('rgb(244, 244, 246)');
    });

    test('Cyrillic renders in brand fonts, not a system fallback', async ({ page, browserName }) => {
        // «Rendered Fonts» доступні лише через Chrome DevTools Protocol.
        test.skip(browserName !== 'chromium', 'CDP-only check');

        // Кирилиця — на українській сторінці: англійська від i18n-routing її не має.
        await page.goto('/uk', { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);

        const cdp = await page.context().newCDPSession(page);

        await cdp.send('DOM.enable');
        await cdp.send('CSS.enable');

        const { root } = await cdp.send('DOM.getDocument');

        async function renderedFonts(selector: string) {
            const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
            const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });

            return fonts;
        }

        const heading = await renderedFonts('h1');
        const paragraph = await renderedFonts('p');

        expect(heading.every(font => font.isCustomFont && font.familyName.startsWith('Fira Sans Extra Condensed'))).toBe(true);
        expect(paragraph.every(font => font.isCustomFont && font.familyName.startsWith('Manrope'))).toBe(true);
    });
});
