import { isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { loadMediaDetails, loadSimilar } from '@/tmdb/media.server';
import type { MediaCard, Page } from '@/tmdb/schemas/cards';
import type { TvDetails } from '@/tmdb/schemas/media';

import { Route } from './$id_.similar';

// Опції роуту `/tv-shows/$id_/similar` (page-similar, 5.1): те саме, що для
// `/movies/$id_/similar` (search, 404 — там), тут — що відрізняється: `media`
// у ключах і тексти документа. Фікстури — 1396.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

type Meta = { title?: string, name?: string, content?: string };

type RouteOptionsUnderTest = {
    loader: (opts: {
        context: { queryClient: { ensureQueryData: (options: unknown) => unknown } },
        params: { id: number },
        deps: { page: number }
    }) => unknown,
    head: (opts: { loaderData?: TvDetails, match: { search: { page: number } } }) => { meta?: Meta[] }
};

const options = Route.options as unknown as RouteOptionsUnderTest;

const breakingBad = async (locale: 'en' | 'uk') => await loadMediaDetails({ media: 'tv', id: 1396, locale }) as TvDetails;

const keyOf = (queryOptions: unknown) => (queryOptions as { queryKey: unknown[] }).queryKey;

function queryClientWith(details: TvDetails, similar: Page<MediaCard>) {
    return {
        ensureQueryData: vi.fn((queryOptions: unknown) => Promise.resolve(keyOf(queryOptions)[ 1 ] === 'media-details' ? details : similar))
    };
}

function metaOf(loaderData: TvDetails, page: number) {
    const meta = options.head({ loaderData, match: { search: { page } } }).meta ?? [];

    return {
        title: meta.find(tag => 'title' in tag)?.title,
        description: meta.find(tag => tag.name === 'description')?.content
    };
}

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('asks for the TV details and similar TV shows and returns the details', async () => {
        overwriteGetLocale(() => 'uk');

        const details = await breakingBad('uk');
        const queryClient = queryClientWith(details, await loadSimilar({ media: 'tv', id: 1396, page: 1, locale: 'uk' }));
        const result = await options.loader({ context: { queryClient }, params: { id: 1396 }, deps: { page: 1 } });

        expect(queryClient.ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual(expect.arrayContaining([
            [ 'tmdb', 'media-details', { media: 'tv', id: 1396, locale: 'uk' } ],
            [ 'tmdb', 'similar', { media: 'tv', id: 1396, page: 1, locale: 'uk' } ]
        ]));
        expect(result).toBe(details);
    });

    test('a show without similar is not found', async () => {
        overwriteGetLocale(() => 'en');

        const queryClient = queryClientWith({ ...await breakingBad('en'), hasSimilar: false }, await loadSimilar({ media: 'tv', id: 1396, page: 1, locale: 'en' }));
        let failure: unknown;

        try {
            await options.loader({ context: { queryClient }, params: { id: 1396 }, deps: { page: 1 } });
        } catch (error) {
            failure = error;
        }

        expect(isNotFound(failure), 'loader throws notFound()').toBe(true);
    });
});

describe('head', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('Similar TV shows: Breaking Bad, page 2', async () => {
        overwriteGetLocale(() => 'en');

        expect(metaOf(await breakingBad('en'), 2)).toEqual({
            title: 'Similar TV shows: Breaking Bad, page 2 | Filmoteka',
            description: 'Similar TV shows to Breaking Bad.'
        });
    });

    test('in Ukrainian', async () => {
        overwriteGetLocale(() => 'uk');

        expect(metaOf(await breakingBad('uk'), 1)).toEqual({
            title: 'Схожі телешоу: Пуститися берега | Фільмотека',
            description: 'Схожі телешоу на Пуститися берега.'
        });
    });

    test('without loaderData it gives nothing', () => {
        expect(options.head({ loaderData: undefined, match: { search: { page: 1 } } })).toEqual({});
    });
});
