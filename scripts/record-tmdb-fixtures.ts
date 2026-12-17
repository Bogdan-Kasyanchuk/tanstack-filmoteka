// Перезапис фікстур TMDB для тестів (design.md, D11).
//
//   node --env-file=.env scripts/record-tmdb-fixtures.ts
//   node --env-file=.env scripts/record-tmdb-fixtures.ts --only trending-movie-day,tv-1396-reviews
//
// `--only` дописує лише названі записи: решта файлів і записів маніфесту
// лишаються як були. Так нова фікстура не зрушує дані, на які вже спираються
// тести (голоси, рекомендації), — повний перезапис робиться свідомо, окремо.
//
// Ходить у справжній TMDB з ключем з .env і кладе сирі відповіді в
// tests/fixtures/tmdb/: `<назва>.<locale>.json` (або `<назва>.json`, якщо
// запит без мови) + маніфест index.json «шлях + параметри → файл».
// Ключ не потрапляє ні в маніфест, ні у файли: параметри маніфесту беруться
// зі списку нижче, а не з URL, і кожен файл перевіряється перед записом.
//
// Параметри запитів мають збігатися з тими, що шле застосунок: lookup
// (tests/fixtures/tmdb/lookup.ts) зіставляє шлях, мову й append_to_response.
// Змінив append в операції — додай його тут і перезапиши фікстури;
// тест «кожна фікстура проходить свою схему» покаже дрейф TMDB.

import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { LOCALES, type Locale, tmdbLanguage } from '../src/lib/locale.ts';
import type { ManifestEntry } from '../tests/fixtures/tmdb/lookup.ts';

const OUT_DIR = join(import.meta.dirname, '..', 'tests', 'fixtures', 'tmdb');
const API_URL = 'https://api.themoviedb.org/3';

type Params = ManifestEntry[ 'params' ];

type FixtureRequest = {
    name: string,
    path: string,
    // `null` — запит без мови (TMDB віддає все однаково)
    locales: readonly Locale[] | null,
    params?: (locale: Locale | null) => Params
};

// Мова відео й картинок: мова сторінки, англійська і «без мови» (design.md, D6).
function mediaLanguages(locale: Locale | null) {
    return locale === 'uk' ? 'uk,en,null' : 'en,null';
}

const DETAILS_APPEND = 'credits,external_ids,videos,recommendations,similar,translations';

const REQUESTS: FixtureRequest[] = [
    // movie 550 — Fight Club
    {
        name: 'movie-550',
        path: 'movie/550',
        locales: LOCALES,
        params: locale => ({ append_to_response: DETAILS_APPEND, include_video_language: mediaLanguages(locale) })
    },
    { name: 'movie-550-recommendations-p2', path: 'movie/550/recommendations', locales: LOCALES, params: () => ({ page: '2' }) },
    // Перша сторінка схожих — для /movies/550/similar (page-similar, D9).
    { name: 'movie-550-similar-p1', path: 'movie/550/similar', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'movie-550-similar-p2', path: 'movie/550/similar', locales: LOCALES, params: () => ({ page: '2' }) },
    // Відгуки завжди англійською (design.md, D6).
    { name: 'movie-550-reviews', path: 'movie/550/reviews', locales: [ 'en' ], params: () => ({ page: '1' }) },

    // tv 1396 — Breaking Bad
    {
        name: 'tv-1396',
        path: 'tv/1396',
        locales: LOCALES,
        params: locale => ({ append_to_response: DETAILS_APPEND, include_video_language: mediaLanguages(locale) })
    },
    { name: 'tv-1396-season-1', path: 'tv/1396', locales: LOCALES, params: () => ({ append_to_response: 'season/1' }) },
    { name: 'tv-1396-similar-p1', path: 'tv/1396/similar', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'tv-1396-season-1-translations', path: 'tv/1396/season/1/translations', locales: null },
    { name: 'tv-1396-reviews', path: 'tv/1396/reviews', locales: [ 'en' ], params: () => ({ page: '1' }) },
    // S1E2 — крок «Next episode» у модалці (page-season-episode-modal, D13).
    ...[ 1, 2 ].map(number => ({
        name: `tv-1396-s1e${ number }`,
        path: `tv/1396/season/1/episode/${ number }`,
        locales: LOCALES,
        // Без include_image_language TMDB віддає в uk нуль кадрів (перевірено 2026-12-11).
        params: (locale: Locale | null) => ({
            append_to_response: 'credits,external_ids,images,videos,translations',
            include_image_language: mediaLanguages(locale),
            include_video_language: mediaLanguages(locale)
        })
    })),

    // person 17288 — Michael Fassbender (дошка Person)
    {
        name: 'person-17288',
        path: 'person/17288',
        locales: LOCALES,
        params: () => ({ append_to_response: 'combined_credits,external_ids,images,translations' })
    },

    { name: 'company-508', path: 'company/508', locales: LOCALES },
    { name: 'network-174', path: 'network/174', locales: LOCALES },

    { name: 'movie-popular', path: 'movie/popular', locales: LOCALES, params: () => ({ page: '1' }) },
    // Список /movies за замовчуванням (page-lists, D9).
    { name: 'movie-now-playing', path: 'movie/now_playing', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'tv-popular', path: 'tv/popular', locales: LOCALES, params: () => ({ page: '1' }) },
    {
        name: 'tv-airing-today',
        path: 'tv/airing_today',
        locales: LOCALES,
        params: () => ({ page: '1', timezone: 'Europe/Kyiv' })
    },
    { name: 'person-popular', path: 'person/popular', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'trending-all-day', path: 'trending/all/day', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'trending-all-week', path: 'trending/all/week', locales: LOCALES, params: () => ({ page: '1' }) },
    // У трендах за день немає жодної людини — /trending?type=person бере окремий список.
    { name: 'trending-person-day', path: 'trending/person/day', locales: LOCALES, params: () => ({ page: '1' }) },
    // Trending today на сторінках деталей (page-movie-tv-details, D12).
    { name: 'trending-movie-day', path: 'trending/movie/day', locales: LOCALES, params: () => ({ page: '1' }) },
    { name: 'trending-tv-day', path: 'trending/tv/day', locales: LOCALES, params: () => ({ page: '1' }) },

    ...([ 'multi', 'movie', 'tv', 'person' ] as const).map(type => ({
        name: `search-${ type }`,
        path: `search/${ type }`,
        locales: LOCALES,
        params: () => ({ query: 'the', include_adult: 'false', page: '1' })
    })),

    { name: 'genre-movie-list', path: 'genre/movie/list', locales: LOCALES }
];

async function record(key: string, only: ReadonlySet<string> | null) {
    await mkdir(OUT_DIR, { recursive: true });

    const requests = only ? REQUESTS.filter(request => only.has(request.name)) : REQUESTS;
    const unknown = only ? [ ...only ].filter(name => !REQUESTS.some(request => request.name === name)) : [];

    if (unknown.length > 0) {
        throw new Error(`Unknown fixtures: ${ unknown.join(', ') }`);
    }

    const fileNames = (request: FixtureRequest) => {
        return (request.locales ?? [ null ]).map(locale => (locale ? `${ request.name }.${ locale }.json` : `${ request.name }.json`));
    };
    const rewritten = new Set(requests.flatMap(fileNames));

    // Повний перезапис прибирає старі фікстури, щоб у теці не лишилося файлів
    // поза маніфестом; `--only` — лише ті, що пише заново.
    for (const file of await readdir(OUT_DIR)) {
        if (file.endsWith('.json') && (only ? rewritten.has(file) : true)) {
            await rm(join(OUT_DIR, file));
        }
    }

    const manifest: ManifestEntry[] = only
        ? (JSON.parse(await readFile(join(OUT_DIR, 'index.json'), 'utf8').catch(() => '[]')) as ManifestEntry[])
            .filter(entry => !rewritten.has(entry.file))
        : [];
    let bytes = 0;

    for (const request of requests) {
        for (const locale of request.locales ?? [ null ]) {
            const params: Params = {
                ...(locale ? { language: tmdbLanguage(locale) } : {}),
                ...request.params?.(locale)
            };
            const url = new URL(`${ API_URL }/${ request.path }`);

            url.search = new URLSearchParams({ ...params, api_key: key }).toString();

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`TMDB ${ response.status } ${ request.path } ${ JSON.stringify(params) }`);
            }

            const text = `${ JSON.stringify(await response.json(), null, 2) }\n`;

            if (text.includes(key)) {
                throw new Error(`TMDB key found in the response of ${ request.path }`);
            }

            const file = locale ? `${ request.name }.${ locale }.json` : `${ request.name }.json`;

            await writeFile(join(OUT_DIR, file), text);
            manifest.push({ file, path: request.path, params });
            bytes += text.length;
            log(`${ file.padEnd(44) } ${ Math.round(text.length / 1024) } KB`);
        }
    }

    // Порядок маніфесту — порядок REQUESTS, тож `--only` не перемішує його.
    const order = REQUESTS.flatMap(fileNames);

    manifest.sort((a, b) => order.indexOf(a.file) - order.indexOf(b.file));
    await writeFile(join(OUT_DIR, 'index.json'), `${ JSON.stringify(manifest, null, 2) }\n`);
    log(`\n${ requests.length } requests, ${ (bytes / 1024 / 1024).toFixed(1) } MB → ${ OUT_DIR }; manifest: ${ manifest.length } fixtures`);
}

function log(line: string) {
    // eslint-disable-next-line no-console -- вивід скрипта
    console.log(line);
}

const key = process.env.TMDB_API_KEY;

if (!key) {
    throw new Error('TMDB_API_KEY is not set. Run: node --env-file=.env scripts/record-tmdb-fixtures.ts');
}

const onlyIndex = process.argv.indexOf('--only');
const only = onlyIndex === -1 ? null : new Set((process.argv[ onlyIndex + 1 ] ?? '').split(',').filter(Boolean));

if (only?.size === 0) {
    throw new Error('--only needs a comma-separated list of fixture names');
}

await record(key, only);
