import { hashKey } from '@tanstack/react-query';
import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, delay, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/env.server';

import { lookup, readFixture } from '../../tests/fixtures/tmdb/lookup';
import { recordingTmdbHandler, tmdbPath } from '../../tests/msw/tmdb';
import { server } from '../../tests/setup';

import { cacheFor } from './cache.server';
import { FRESHNESS } from './freshness';
import { searchInput, searchPreviewInput, searchPreviewQueryOptions, searchQueryOptions } from './search';
import { PREVIEW_SIZE, loadSearch, loadSearchPreview } from './search.server';

vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const the = { type: 'multi', query: 'the', adult: false, page: 1, locale: 'en' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

function searchPage(total: number, results: unknown[] = []) {
    return { page: 1, results, total_pages: Math.ceil(total / 20), total_results: total };
}

describe('search input', () => {
    test('a blank query is rejected', () => {
        expect(searchInput.safeParse({ ...the, query: '   ' }).success).toBe(false);
        expect(searchPreviewInput.safeParse({ query: '   ', adult: false, locale: 'en' }).success).toBe(false);
    });

    test('the query is trimmed', () => {
        expect(searchInput.parse({ ...the, query: '  the  ' }).query).toBe('the');
    });

    test('adult must be a boolean', () => {
        expect(searchInput.safeParse({ ...the, adult: 'foo' }).success).toBe(false);
        expect(searchPreviewInput.safeParse({ query: 'the', adult: 'foo', locale: 'en' }).success).toBe(false);
    });

    test('an unknown search type is rejected', () => {
        expect(searchInput.safeParse({ ...the, type: 'collection' }).success).toBe(false);
    });
});

describe('loadSearch', () => {
    test('multi: mixed cards; query, adult and page reach TMDB', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));

        const page = await loadSearch(the);
        const url = requests[ 0 ]!;

        expect(tmdbPath(url)).toBe('search/multi');
        expect(url.searchParams.get('query')).toBe('the');
        expect(url.searchParams.get('include_adult')).toBe('false');
        expect(url.searchParams.get('page')).toBe('1');
        expect(page.results.length).toBeGreaterThan(0);
        expect(page.results.every(item => [ 'movie', 'tv', 'person' ].includes(item.media))).toBe(true);
    });

    test('person: person cards', async () => {
        const page = await loadSearch({ ...the, type: 'person' });

        expect(page.results.every(item => item.media === 'person')).toBe(true);
    });

    test('a page past the last one is not found', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/search/movie`, () => {
            return HttpResponse.json({ page: 50, results: [], total_pages: 3, total_results: 47 });
        }));

        expect(isNotFound(await failureOf(loadSearch({ ...the, type: 'movie', page: 50 })))).toBe(true);
    });

    test('an empty first page is an empty result, not a 404', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/search/multi`, () => {
            return HttpResponse.json(searchPage(0));
        }));

        await expect(loadSearch({ ...the, query: 'qwzxqwzx' }))
            .resolves.toEqual({ page: 1, totalPages: 0, totalResults: 0, results: [] });
    });

    test('search freshness: the CDN does not store it', async () => {
        await loadSearch(the);

        expect(cacheFor).toHaveBeenCalledWith('search');
    });
});

describe('loadSearchPreview', () => {
    test('three requests, all in flight at once', async () => {
        let inFlight = 0;
        let maxInFlight = 0;
        const paths: string[] = [];

        server.use(http.get(`${ env.TMDB_API_URL }/search/*`, async ({ request }) => {
            const url = new URL(request.url);

            paths.push(tmdbPath(url));
            inFlight += 1;
            maxInFlight = Math.max(maxInFlight, inFlight);
            await delay(20);
            inFlight -= 1;

            const result = lookup(tmdbPath(url), url.searchParams);

            return HttpResponse.json(result.body as Record<string, unknown>, { status: result.status });
        }));

        await loadSearchPreview({ query: 'the', adult: false, locale: 'en' });

        expect(paths.sort()).toEqual([ 'search/movie', 'search/person', 'search/tv' ]);
        expect(maxInFlight).toBe(3);
    });

    test(`at most ${ PREVIEW_SIZE } cards per group, each of its own type`, async () => {
        const preview = await loadSearchPreview({ query: 'the', adult: false, locale: 'uk' });

        expect(preview.groups.movie).toHaveLength(PREVIEW_SIZE);
        expect(preview.groups.tv).toHaveLength(PREVIEW_SIZE);
        expect(preview.groups.person).toHaveLength(PREVIEW_SIZE);
        expect(preview.groups.movie.every(item => item.media === 'movie')).toBe(true);
        expect(preview.groups.tv.every(item => item.media === 'tv')).toBe(true);
        expect(preview.groups.person.every(item => item.media === 'person')).toBe(true);
    });

    test('counters are TMDB totals, not preview lengths; all is their sum', async () => {
        const movies = readFixture('search-movie.en.json').results;

        server.use(
            http.get(`${ env.TMDB_API_URL }/search/movie`, () => {
                return HttpResponse.json(searchPage(250, movies));
            }),
            http.get(`${ env.TMDB_API_URL }/search/tv`, () => {
                return HttpResponse.json(searchPage(40, readFixture('search-tv.en.json').results.slice(0, 2)));
            }),
            http.get(`${ env.TMDB_API_URL }/search/person`, () => {
                return HttpResponse.json(searchPage(0));
            })
        );

        const preview = await loadSearchPreview({ query: 'the', adult: false, locale: 'en' });

        expect(preview.counts).toEqual({
            movie: { total: 250, capped: false },
            tv: { total: 40, capped: false },
            person: { total: 0, capped: false },
            all: { total: 290, capped: false }
        });
        expect(preview.groups.tv).toHaveLength(2);
        expect(preview.groups.person).toEqual([]);
    });

    test('a total at the TMDB cap is marked as incomplete, and so is all', async () => {
        // Фікстури «the» — саме такий випадок: TMDB повертає 10 000 у кожному типі.
        const preview = await loadSearchPreview({ query: 'the', adult: false, locale: 'en' });

        expect(preview.counts.movie).toEqual({ total: 10_000, capped: true });
        expect(preview.counts.all).toEqual({ total: 30_000, capped: true });
    });

    test('search freshness', async () => {
        await loadSearchPreview({ query: 'the', adult: false, locale: 'en' });

        expect(cacheFor).toHaveBeenCalledWith('search');
    });
});

describe('search query options', () => {
    test('the key holds every input value; freshness of search', () => {
        const options = searchQueryOptions({ ...the, type: 'tv', page: 3, locale: 'uk' });

        expect(JSON.stringify(options.queryKey)).toContain('"tv"');
        expect(hashKey(options.queryKey)).not.toBe(hashKey(searchQueryOptions(the).queryKey));
        expect(options.staleTime).toBe(FRESHNESS.search.staleTime);
    });

    test('preview: locale and adult separate entries', () => {
        const base = { query: 'the', adult: false, locale: 'en' } as const;
        const key = (input: typeof base | { query: string, adult: boolean, locale: 'en' | 'uk' }) => {
            return hashKey(searchPreviewQueryOptions(input).queryKey);
        };

        expect(key({ ...base, locale: 'uk' })).not.toBe(key(base));
        expect(key({ ...base, adult: true })).not.toBe(key(base));
        expect(searchPreviewQueryOptions(base).staleTime).toBe(FRESHNESS.search.staleTime);
    });
});
