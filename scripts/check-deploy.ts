// Перевірка задеплоєного сайту (задача 9.1 tmdb-data-layer; сторінки деталей —
// page-movie-tv-details, 10.3; сторінки схожих — page-similar, 7.5; сторінка
// сезону й модалка епізоду — page-season-episode-modal, 9.5; сторінка людини —
// page-person, 8.2; пошук — search, 5.3).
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
        // Сторінки деталей (page-movie-tv-details): назва в h1 і `<title>` мовою
        // адреси, деталі з TMDB за ключем з Netlify.
        name: 'details pages show their titles in both languages',
        run: async () => {
            const pages = [
                [ '/movies/550', 'en', 'Fight Club | Filmoteka' ],
                [ '/tv-shows/1396', 'en', 'Breaking Bad | Filmoteka' ],
                [ '/uk/movies/550', 'uk', 'Бійцівський клуб | Фільмотека' ],
                [ '/uk/tv-shows/1396', 'uk', 'Пуститися берега | Фільмотека' ]
            ] as const;

            for (const [ path, lang, title ] of pages) {
                const { response, body } = await get(path);
                const actualLang = /<html[^>]*\slang="([^"]*)"/.exec(body)?.[ 1 ];
                const actualTitle = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

                if (response.status !== 200 || actualLang !== lang || actualTitle !== title) {
                    return `${ path }: status ${ response.status }, lang ${ JSON.stringify(actualLang) }, title ${ JSON.stringify(actualTitle) }`;
                }
            }

            return null;
        }
    },
    {
        // Відгуки — у тому самому HTML (D2: паралельний loader без стрімінгу).
        name: 'reviews of /movies/550 are in the HTML',
        run: async () => {
            const { body } = await get('/movies/550');

            return /<h2[^>]*>Reviews<\/h2>/.test(body) && body.includes('<article') ? null : 'no Reviews section with articles';
        }
    },
    {
        // `params.parse` (не число, 0, ведучі нулі) і невідомий TMDB id — 404.
        name: 'wrong details addresses answer 404',
        run: async () => {
            for (const path of [ '/movies/abc', '/movies/0550', '/movies/999999999', '/tv-shows/0' ]) {
                const { response } = await get(path);

                if (response.status !== 404) {
                    return `${ path }: status ${ response.status }`;
                }
            }

            return null;
        }
    },
    {
        // Документ деталей кешується за найкоротшим класом — тренди (`list`, 3600).
        name: 'the second request of /movies/550 is a CDN hit for at most an hour',
        run: async () => {
            await get('/movies/550');

            const { response } = await get('/movies/550');
            const status = response.headers.get('cache-status') ?? '';
            const ttl = Number(/ttl=(\d+)/.exec(status)?.[ 1 ]);

            if (!/;\s*hit\b/i.test(status)) {
                return `Cache-Status is ${ JSON.stringify(status) }`;
            }

            return Number.isNaN(ttl) || ttl <= 3600 ? null : `ttl ${ ttl } is longer than an hour`;
        }
    },
    {
        // Сторінки схожих (page-similar): назва тайтлу в `<title>` мовою адреси —
        // з деталей і схожих з TMDB за ключем з Netlify.
        name: 'similar pages show their titles in both languages',
        run: async () => {
            const pages = [
                [ '/movies/550/similar', 'Similar movies: Fight Club | Filmoteka' ],
                [ '/uk/movies/550/similar', 'Схожі фільми: Бійцівський клуб | Фільмотека' ]
            ] as const;

            for (const [ path, title ] of pages) {
                const { response, body } = await get(path);
                const actualTitle = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

                if (response.status !== 200 || actualTitle !== title) {
                    return `${ path }: status ${ response.status }, title ${ JSON.stringify(actualTitle) }`;
                }
            }

            return null;
        }
    },
    {
        // Обидва запити схожих — клас `details` (86400): документ кешується на добу.
        name: 'the second request of /movies/550/similar is a CDN hit for at most a day',
        run: async () => {
            await get('/movies/550/similar');

            const { response } = await get('/movies/550/similar');
            const status = response.headers.get('cache-status') ?? '';
            const ttl = Number(/ttl=(\d+)/.exec(status)?.[ 1 ]);

            if (!/;\s*hit\b/i.test(status)) {
                return `Cache-Status is ${ JSON.stringify(status) }`;
            }

            return Number.isNaN(ttl) || ttl <= 86400 ? null : `ttl ${ ttl } is longer than a day`;
        }
    },
    {
        // Сторінка сезону (page-season-episode-modal): `<title>` сезону й, з
        // `?episode`, епізоду мовою адреси — з TMDB за ключем з Netlify.
        name: 'season pages show their titles in both languages',
        run: async () => {
            const pages = [
                [ '/tv-shows/1396/season/1', 'Breaking Bad: Season 1 | Filmoteka' ],
                [ '/tv-shows/1396/season/1?episode=1', 'Pilot — Breaking Bad: Season 1 | Filmoteka' ],
                [ '/uk/tv-shows/1396/season/1', 'Пуститися берега: Сезон 1 | Фільмотека' ]
            ] as const;

            for (const [ path, title ] of pages) {
                const { response, body } = await get(path);
                const actualTitle = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

                if (response.status !== 200 || actualTitle !== title) {
                    return `${ path }: status ${ response.status }, title ${ JSON.stringify(actualTitle) }`;
                }
            }

            return null;
        }
    },
    {
        // Сезон і епізод — клас `details` (86400): документ кешується на добу.
        name: 'the second request of /tv-shows/1396/season/1?episode=1 is a CDN hit for at most a day',
        run: async () => {
            await get('/tv-shows/1396/season/1?episode=1');

            const { response } = await get('/tv-shows/1396/season/1?episode=1');
            const status = response.headers.get('cache-status') ?? '';
            const ttl = Number(/ttl=(\d+)/.exec(status)?.[ 1 ]);

            if (!/;\s*hit\b/i.test(status)) {
                return `Cache-Status is ${ JSON.stringify(status) }`;
            }

            return Number.isNaN(ttl) || ttl <= 86400 ? null : `ttl ${ ttl } is longer than a day`;
        }
    },
    {
        // Сторінка людини (page-person): ім'я в `<title>` мовою адреси — з TMDB
        // за ключем з Netlify.
        name: 'person pages show their titles in both languages',
        run: async () => {
            const pages = [
                [ '/people/17288', 'Michael Fassbender | Filmoteka' ],
                [ '/uk/people/17288', 'Майкл Фассбендер | Фільмотека' ]
            ] as const;

            for (const [ path, title ] of pages) {
                const { response, body } = await get(path);
                const actualTitle = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

                if (response.status !== 200 || actualTitle !== title) {
                    return `${ path }: status ${ response.status }, title ${ JSON.stringify(actualTitle) }`;
                }
            }

            return null;
        }
    },
    {
        name: '/people/abc answers 404',
        run: async () => {
            const { response } = await get('/people/abc');

            return response.status === 404 ? null : `status ${ response.status }`;
        }
    },
    {
        // Найкоротший клас документа — тренди (`list`, 3600).
        name: 'the second request of /people/17288 is a CDN hit for at most an hour',
        run: async () => {
            await get('/people/17288');

            const { response } = await get('/people/17288');
            const status = response.headers.get('cache-status') ?? '';
            const ttl = Number(/ttl=(\d+)/.exec(status)?.[ 1 ]);

            if (!/;\s*hit\b/i.test(status)) {
                return `Cache-Status is ${ JSON.stringify(status) }`;
            }

            return Number.isNaN(ttl) || ttl <= 3600 ? null : `ttl ${ ttl } is longer than an hour`;
        }
    },
    {
        // Пошук (зміна search): назва з запитом і мовою адреси; без запиту — розділ.
        name: 'search pages show their titles in both languages',
        run: async () => {
            const pages = [
                [ '/search?query=the', 'Results for “the” | Filmoteka' ],
                [ '/uk/search', 'Пошук | Фільмотека' ]
            ] as const;

            for (const [ path, title ] of pages) {
                const { response, body } = await get(path);
                const actualTitle = /<title>([^<]*)<\/title>/.exec(body)?.[ 1 ];

                if (response.status !== 200 || actualTitle !== title) {
                    return `${ path }: status ${ response.status }, title ${ JSON.stringify(actualTitle) }`;
                }
            }

            return null;
        }
    },
    {
        // Клас `search` — `no-store`: запитів безліч, кешувати документ нема сенсу.
        name: 'the second request of /search?query=the is not a CDN hit',
        run: async () => {
            await get('/search?query=the');

            const { response } = await get('/search?query=the');
            const status = response.headers.get('cache-status') ?? '';

            return /;\s*hit\b/i.test(status) ? `Cache-Status is ${ JSON.stringify(status) }` : null;
        }
    },
    {
        name: '/search?type=collection answers 404',
        run: async () => {
            const { response } = await get('/search?query=the&type=collection');

            return response.status === 404 ? null : `status ${ response.status }`;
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
