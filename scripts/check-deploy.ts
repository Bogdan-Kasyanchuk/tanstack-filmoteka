// Перевірка задеплоєного сайту (задача 9.1 tmdb-data-layer).
//
//   node scripts/check-deploy.ts https://develop--<сайт>.netlify.app
//   node --env-file=.env scripts/check-deploy.ts <url>   # + пошук самого ключа
//
// Перевіряє те, чого не бачать ні Vitest, ні e2e на моку: справжній TMDB
// за ключем з Netlify, CDN-кеш відповіді й закритість від індексації.
// Виконує всі перевірки й виходить з кодом 1, якщо хоч одна не пройшла.

// Модуль без імпортів — `export {}` дозволяє top-level await.
export {};

type Check = {
    name: string,
    run: () => Promise<string | null>
};

const base = process.argv[ 2 ]?.replace(/\/+$/, '');

if (!base) {
    throw new Error('Usage: node scripts/check-deploy.ts <url>');
}

// Свіжий HTML на кожну перевірку, крім кешу: там важливий саме порядок двох запитів.
async function get(path: string) {
    const response = await fetch(`${ base }${ path }`, { redirect: 'follow' });

    return { response, body: await response.text() };
}

const checks: Check[] = [
    {
        name: '/robots.txt closes the site',
        run: async () => {
            const { body } = await get('/robots.txt');

            return /^Disallow:\s*\/\s*$/m.test(body) ? null : 'no "Disallow: /"';
        }
    },
    {
        name: '<title> of / is Filmoteka',
        run: async () => {
            const { body } = await get('/');
            const title = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

            return title === 'Filmoteka' ? null : `title is ${ JSON.stringify(title) }`;
        }
    },
    {
        // Головна (page-home): hero з поточним популярним фільмом і ряди трендів.
        name: '/ shows popular movies and trends from TMDB',
        run: async () => {
            const { body } = await get('/');
            const start = body.indexOf('data-testid="home-hero"');

            if (start === -1) {
                return 'no data-testid="home-hero"';
            }

            const hero = body.slice(start, body.indexOf('</section>', start));
            const title = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(hero)?.[ 1 ]?.replace(/<[^>]+>/g, '').trim();

            if (!title) {
                return 'the hero has no movie title';
            }

            if (!/href="\/movies\/\d+"/.test(hero)) {
                return 'the hero has no link to the movie';
            }

            const rows = body.slice(body.indexOf('</section>', start)).match(/<ul[^>]*>\s*<li[\s>]/g) ?? [];

            return rows.length >= 3 ? null : `${ rows.length } of 3 trending rows have cards`;
        }
    },
    {
        // Netlify: `"Netlify Edge"; hit` або `"Netlify Durable"; hit`; промах — `fwd=miss`.
        name: 'the second request of / is a CDN hit',
        run: async () => {
            await get('/');

            const { response } = await get('/');
            const status = response.headers.get('cache-status');

            return status && /;\s*hit\b/i.test(status) ? null : `Cache-Status is ${ JSON.stringify(status) }`;
        }
    },
    {
        // Мова з URL (i18n-routing, D8): документ /uk — українською.
        name: '/uk is a Ukrainian document',
        run: async () => {
            const { response, body } = await get('/uk');
            const lang = /<html[^>]*\slang="([^"]*)"/.exec(body)?.[ 1 ];

            if (response.status !== 200) {
                return `status ${ response.status }`;
            }

            return lang === 'uk' ? null : `lang is ${ JSON.stringify(lang) }`;
        }
    },
    {
        // Канонізація (i18n-routing, D3): лише для запиту документа, тож
        // заголовок як у браузерної навігації, а редирект не виконуємо.
        name: '/en redirects to / for a document request',
        run: async () => {
            const response = await fetch(`${ base }/en`, {
                redirect: 'manual',
                headers: { 'Sec-Fetch-Dest': 'document' }
            });
            const location = response.headers.get('location');

            if (response.status !== 307) {
                return `status ${ response.status }`;
            }

            return location && new URL(location, base).pathname === '/' ? null : `Location is ${ JSON.stringify(location) }`;
        }
    },
    {
        name: '/ does not leak the TMDB key',
        run: async () => {
            const { body } = await get('/');
            const key = process.env.TMDB_API_KEY;

            if (body.includes('api_key')) {
                return 'the HTML contains "api_key"';
            }

            return key && body.includes(key) ? 'the HTML contains the TMDB key' : null;
        }
    }
];

/* eslint-disable no-console -- вивід скрипта */
let failed = 0;

for (const check of checks) {
    let problem: string | null;

    try {
        problem = await check.run();
    } catch (error) {
        problem = error instanceof Error ? error.message : String(error);
    }

    if (problem) {
        failed += 1;
        console.log(`✗ ${ check.name }: ${ problem }`);
    } else {
        console.log(`✓ ${ check.name }`);
    }
}

console.log(failed ? `\n${ failed } of ${ checks.length } checks failed for ${ base }` : `\nAll checks passed for ${ base }`);
/* eslint-enable no-console */

process.exitCode = failed ? 1 : 0;
