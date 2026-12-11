import { hashKey } from '@tanstack/react-query';
import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/env.server';

import { readFixture } from '../../tests/fixtures/tmdb/lookup';
import { recordingTmdbHandler, tmdbPath } from '../../tests/msw/tmdb';
import { server } from '../../tests/setup';

import { cacheFor } from './cache.server';
import { FRESHNESS } from './freshness';
import {
    homeHeroQueryOptions,
    mediaListInput,
    mediaListQueryOptions,
    peopleListInput,
    peopleListQueryOptions,
    trendingInput,
    trendingQueryOptions
} from './lists';
import { loadHomeHero, loadMediaList, loadPeopleList, loadTrending } from './lists.server';

// Операції lists.*: getMediaList (задача 5.2, 👤 — контракт: що приймає вхід,
// що повертає завантаження, з чого складається ключ), getTrending,
// getPeopleList, getHomeHero (задачі 6.1–6.2).

// Заголовки відповіді Start у Vitest недоступні; тут важливо лише, з яким
// класом свіжості викликано cacheFor (сам cacheFor — cache.server.test.ts).
vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const popularMovies = { media: 'movie', type: 'popular', page: 1, locale: 'en' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

describe('mediaListInput', () => {
    test('accepts a movie list type', () => {
        expect(mediaListInput.safeParse({ ...popularMovies, type: 'now_playing' }).success).toBe(true);
    });

    test('accepts a TV list type for TV', () => {
        expect(mediaListInput.safeParse({ ...popularMovies, media: 'tv', type: 'airing_today' }).success).toBe(true);
    });

    test('rejects a TV list type for movies', () => {
        expect(mediaListInput.safeParse({ ...popularMovies, type: 'airing_today' }).success).toBe(false);
    });

    test.each([ 0, 501, 1.5 ])('rejects page %j', page => {
        expect(mediaListInput.safeParse({ ...popularMovies, page }).success).toBe(false);
    });

    test('rejects an unsupported locale', () => {
        expect(mediaListInput.safeParse({ ...popularMovies, locale: 'de' }).success).toBe(false);
    });
});

describe('loadMediaList', () => {
    test('movie/popular in en: a page of movie cards', async () => {
        const raw = readFixture('movie-popular.en.json');
        const page = await loadMediaList(popularMovies);

        expect(page).toMatchObject({ page: 1, totalPages: 500, totalResults: raw.total_results });
        expect(page.results[ 0 ]).toEqual({
            key: `movie-${ raw.results[ 0 ].id }`,
            media: 'movie',
            id: raw.results[ 0 ].id,
            title: raw.results[ 0 ].title,
            posterPath: raw.results[ 0 ].poster_path,
            date: raw.results[ 0 ].release_date,
            score: raw.results[ 0 ].vote_count > 0 ? raw.results[ 0 ].vote_average : null,
            voteCount: raw.results[ 0 ].vote_count,
            adult: raw.results[ 0 ].adult
        });
    });

    test('movie/popular in uk: titles in Ukrainian', async () => {
        const raw = readFixture('movie-popular.uk.json');
        const page = await loadMediaList({ ...popularMovies, locale: 'uk' });

        expect(page.results.map(item => item.title))
            .toEqual(raw.results.map((item: { title: string }) => item.title));
    });

    test('tv/airing_today is counted in the Kyiv time zone', async () => {
        let url: URL | undefined;

        server.use(http.get(`${ env.TMDB_API_URL }/tv/airing_today`, ({ request }) => {
            url = new URL(request.url);

            return HttpResponse.json(readFixture('tv-airing-today.en.json'));
        }));

        const page = await loadMediaList({ media: 'tv', type: 'airing_today', page: 1, locale: 'en' });

        expect(url?.searchParams.get('timezone')).toBe('Europe/Kyiv');
        expect(page.results[ 0 ]).toMatchObject({ media: 'tv' });
    });

    test('asks TMDB for the requested page', async () => {
        let url: URL | undefined;

        server.use(http.get(`${ env.TMDB_API_URL }/movie/top_rated`, ({ request }) => {
            url = new URL(request.url);

            return HttpResponse.json({ ...readFixture('movie-popular.en.json'), page: 3 });
        }));

        await loadMediaList({ ...popularMovies, type: 'top_rated', page: 3 });

        expect(url?.searchParams.get('page')).toBe('3');
    });

    test('a page past the results is not found', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/movie/popular`, () => {
            return HttpResponse.json({ page: 2, results: [], total_pages: 1, total_results: 12 });
        }));

        const error = await failureOf(loadMediaList({ ...popularMovies, page: 2 }));

        expect(isNotFound(error)).toBe(true);
    });

    test('sets the CDN freshness of a list', async () => {
        await loadMediaList(popularMovies);

        expect(cacheFor).toHaveBeenCalledWith('list');
    });
});

// Значення-листки ключа, хоч би як його вкладено: `['tmdb', 'media-list', input]`
// і `['tmdb', 'media-list', media, type, page, locale]` — обидва чесні.
function keyValues(value: unknown): unknown[] {
    if (Array.isArray(value)) {
        return value.flatMap(keyValues);
    }

    if (value !== null && typeof value === 'object') {
        return Object.values(value).flatMap(keyValues);
    }

    return [ value ];
}

describe('mediaListQueryOptions', () => {
    test('the key holds every input value, the locale included', () => {
        const values = keyValues(mediaListQueryOptions({ media: 'tv', type: 'top_rated', page: 7, locale: 'uk' }).queryKey);

        expect(values).toEqual(expect.arrayContaining([ 'tv', 'top_rated', 7, 'uk' ]));
    });

    test('en and uk are different cache entries', () => {
        expect(hashKey(mediaListQueryOptions(popularMovies).queryKey))
            .not.toBe(hashKey(mediaListQueryOptions({ ...popularMovies, locale: 'uk' }).queryKey));
    });

    test('the same input is the same entry, whatever the property order', () => {
        const reordered = { locale: 'en', page: 1, type: 'popular', media: 'movie' } as const;

        expect(hashKey(mediaListQueryOptions(reordered).queryKey))
            .toBe(hashKey(mediaListQueryOptions(popularMovies).queryKey));
    });

    test('freshness comes from the list class', () => {
        expect(mediaListQueryOptions(popularMovies).staleTime).toBe(FRESHNESS.list.staleTime);
    });
});

describe('trendingInput', () => {
    test('accepts every type and period', () => {
        for (const type of [ 'all', 'movie', 'tv', 'person' ]) {
            for (const time of [ 'day', 'week' ]) {
                expect(trendingInput.safeParse({ type, time, page: 1, locale: 'uk' }).success).toBe(true);
            }
        }
    });

    test('rejects an unknown period and a page past the limit', () => {
        expect(trendingInput.safeParse({ type: 'all', time: 'month', page: 1, locale: 'en' }).success).toBe(false);
        expect(trendingInput.safeParse({ type: 'all', time: 'day', page: 501, locale: 'en' }).success).toBe(false);
    });
});

describe('loadTrending', () => {
    test('all: mixed cards by media type, from trending/all/day', async () => {
        const raw = readFixture('trending-all-day.en.json');
        const page = await loadTrending({ type: 'all', time: 'day', page: 1, locale: 'en' });

        expect(page.results.map(item => item.media))
            .toEqual(raw.results.map((item: { media_type: string }) => item.media_type));
        expect(cacheFor).toHaveBeenCalledWith('list');
    });

    test('person/week: person cards from trending/person/week', async () => {
        const requests: URL[] = [];

        server.use(http.get(`${ env.TMDB_API_URL }/trending/person/week`, ({ request }) => {
            requests.push(new URL(request.url));

            return HttpResponse.json(readFixture('person-popular.en.json'));
        }));

        const page = await loadTrending({ type: 'person', time: 'week', page: 1, locale: 'en' });

        expect(requests.map(tmdbPath)).toEqual([ 'trending/person/week' ]);
        expect(page.results.every(item => item.media === 'person')).toBe(true);
    });

    test('movie: movie cards even without media_type in the response', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/trending/movie/day`, () => {
            return HttpResponse.json(readFixture('movie-popular.en.json'));
        }));

        const page = await loadTrending({ type: 'movie', time: 'day', page: 1, locale: 'en' });

        expect(page.results.every(item => item.media === 'movie')).toBe(true);
    });

    test('a page past the results is not found', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/trending/all/day`, () => {
            return HttpResponse.json({ page: 9, results: [], total_pages: 3, total_results: 55 });
        }));

        expect(isNotFound(await failureOf(loadTrending({ type: 'all', time: 'day', page: 9, locale: 'en' })))).toBe(true);
    });
});

describe('trendingQueryOptions', () => {
    // O6: головна й /trending/day p1 будують вхід кожна сама — запис кешу один.
    test('the home page and /trending/day share one cache entry', () => {
        const fromHome = trendingQueryOptions({ type: 'all', time: 'day', page: 1, locale: 'en' });
        const fromTrendingPage = trendingQueryOptions({ locale: 'en', page: 1, time: 'day', type: 'all' });

        expect(hashKey(fromHome.queryKey)).toBe(hashKey(fromTrendingPage.queryKey));
    });

    test('the key holds every input value; freshness of a list', () => {
        const options = trendingQueryOptions({ type: 'tv', time: 'week', page: 2, locale: 'uk' });

        expect(keyValues(options.queryKey)).toEqual(expect.arrayContaining([ 'tv', 'week', 2, 'uk' ]));
        expect(options.staleTime).toBe(FRESHNESS.list.staleTime);
    });
});

describe('people list', () => {
    test('input: page and locale only', () => {
        expect(peopleListInput.safeParse({ page: 1, locale: 'uk' }).success).toBe(true);
        expect(peopleListInput.safeParse({ page: 0, locale: 'uk' }).success).toBe(false);
    });

    test('person/popular: person cards, list freshness', async () => {
        const raw = readFixture('person-popular.uk.json');
        const page = await loadPeopleList({ page: 1, locale: 'uk' });

        expect(page.results.map(item => item.name)).toEqual(raw.results.map((item: { name: string }) => item.name));
        expect(page.results.every(item => item.media === 'person')).toBe(true);
        expect(cacheFor).toHaveBeenCalledWith('list');
    });

    test('the key holds page and locale; freshness of a list', () => {
        const options = peopleListQueryOptions({ page: 4, locale: 'uk' });

        expect(keyValues(options.queryKey)).toEqual(expect.arrayContaining([ 4, 'uk' ]));
        expect(options.staleTime).toBe(FRESHNESS.list.staleTime);
    });
});

describe('loadHomeHero', () => {
    // Жанри кешуються в пам'яті модуля на добу. Кожен тест «переводить годинник»
    // на два дні вперед, щоб почати з холодного кешу.
    let now = Date.now();

    beforeEach(() => {
        now += 2 * 24 * 60 * 60 * 1000;
        vi.useFakeTimers({ toFake: [ 'Date' ] });
        vi.setSystemTime(now);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('popular movies of page 1 with genre names and overview', async () => {
        const raw = readFixture('movie-popular.en.json');
        const genres = new Map(readFixture('genre-movie-list.en.json').genres.map((genre: { id: number, name: string }) => [ genre.id, genre.name ]));
        const hero = await loadHomeHero({ locale: 'en' });
        const first = raw.results[ 0 ];

        expect(hero).toHaveLength(raw.results.length);
        expect(hero[ 0 ]).toMatchObject({
            key: `movie-${ first.id }`,
            backdropPath: first.backdrop_path,
            genres: first.genre_ids.map((id: number) => genres.get(id))
        });
        expect(hero[ 0 ]).not.toHaveProperty('genreIds');
        expect(cacheFor).toHaveBeenCalledWith('list');
    });

    test('genres are fetched once a day per locale', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));

        await loadHomeHero({ locale: 'en' });
        await loadHomeHero({ locale: 'en' });

        expect(requests.map(tmdbPath).filter(path => path === 'genre/movie/list')).toHaveLength(1);

        vi.setSystemTime(now + 25 * 60 * 60 * 1000);
        await loadHomeHero({ locale: 'en' });

        expect(requests.map(tmdbPath).filter(path => path === 'genre/movie/list')).toHaveLength(2);
    });

    test('genres are in the page language', async () => {
        const genres = readFixture('genre-movie-list.uk.json').genres.map((genre: { name: string }) => genre.name);
        const hero = await loadHomeHero({ locale: 'uk' });

        expect(hero.flatMap(item => item.genres).every(name => genres.includes(name))).toBe(true);
    });

    test('an empty Ukrainian overview falls back to English with exactly one extra request', async () => {
        const uk = readFixture('movie-popular.uk.json');
        const en = readFixture('movie-popular.en.json');
        const requests: URL[] = [];

        // Єдиний порожній опис — у першого фільму.
        for (const item of uk.results) {
            item.overview ||= 'Опис';
        }

        uk.results[ 0 ].overview = '';

        server.use(http.get(`${ env.TMDB_API_URL }/movie/popular`, ({ request }) => {
            const url = new URL(request.url);

            requests.push(url);

            return HttpResponse.json(url.searchParams.get('language') === 'uk-UA' ? uk : en);
        }));

        const hero = await loadHomeHero({ locale: 'uk' });
        const english = en.results.find((item: { id: number }) => item.id === uk.results[ 0 ].id);

        expect(requests.map(url => url.searchParams.get('language'))).toEqual([ 'uk-UA', 'en-US' ]);
        expect(hero[ 0 ]!.overview).toBe(english.overview);
        expect(hero[ 1 ]!.overview).toBe(uk.results[ 1 ].overview);
    });

    test('no extra request when every Ukrainian overview is there', async () => {
        const uk = readFixture('movie-popular.uk.json');
        const requests: URL[] = [];

        for (const item of uk.results) {
            item.overview ||= 'Опис';
        }

        server.use(http.get(`${ env.TMDB_API_URL }/movie/popular`, ({ request }) => {
            requests.push(new URL(request.url));

            return HttpResponse.json(uk);
        }));

        await loadHomeHero({ locale: 'uk' });

        expect(requests).toHaveLength(1);
    });

    test('the key holds the locale; freshness of a list', () => {
        const options = homeHeroQueryOptions({ locale: 'uk' });

        expect(keyValues(options.queryKey)).toContain('uk');
        expect(options.staleTime).toBe(FRESHNESS.list.staleTime);
    });
});
