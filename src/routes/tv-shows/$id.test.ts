import { isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { loadMediaDetails } from '@/tmdb/media.server';
import type { TvDetails } from '@/tmdb/schemas/media';

import { Route } from './$id';

// Опції роуту `/tv-shows/$id` як чисті функції (page-movie-tv-details, D1;
// spec «Details addresses», «Details document») — те саме, що для
// `/movies/$id`, на фікстурі 1396. Що роутер робить з ними сам — e2e у
// tests/e2e/details.spec.ts.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

type Meta = { title?: string, name?: string, content?: string };

type Link = { rel?: string, as?: string, imageSrcSet?: string, imageSizes?: string, fetchPriority?: string };

type RouteOptionsUnderTest = {
    params?: {
        parse?: (raw: { id: string }) => { id: number },
        stringify?: (params: { id: number }) => { id: string }
    },
    loader?: (opts: {
        context: { queryClient: { ensureQueryData: (options: unknown) => unknown, prefetchInfiniteQuery: (options: unknown) => unknown } },
        params: { id: number }
    }) => unknown,
    head?: (opts: { loaderData?: TvDetails }) => { meta?: Meta[], links?: Link[] }
};

const options = Route.options as unknown as RouteOptionsUnderTest;

function parse(id: string) {
    expect(options.params?.parse, 'params.parse is defined').toBeTypeOf('function');

    return options.params!.parse!({ id });
}

function failureOf(run: () => unknown): unknown {
    try {
        run();
    } catch (error) {
        return error;
    }

    return undefined;
}

function head(loaderData?: TvDetails) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    return options.head!({ loaderData });
}

const breakingBad = async (locale: 'en' | 'uk' = 'en') => await loadMediaDetails({ media: 'tv', id: 1396, locale }) as TvDetails;

describe('params', () => {
    test('a TMDB id becomes a number', () => {
        expect(parse('1396')).toEqual({ id: 1396 });
    });

    // Одна адреса на фільм: без літер, нуля й ведучих нулів (D1).
    test.each([ 'abc', '0', '01396' ])('%j is not found', id => {
        expect(isNotFound(failureOf(() => parse(id))), 'params.parse throws notFound()').toBe(true);
    });

    test('stringify gives the id back for links', () => {
        expect(options.params?.stringify, 'params.stringify is defined').toBeTypeOf('function');
        expect(options.params!.stringify!({ id: 1396 })).toEqual({ id: '1396' });
    });
});

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('puts the tv show details of the current language into the Query cache and returns them', async () => {
        overwriteGetLocale(() => 'uk');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await breakingBad();
        const ensureQueryData = vi.fn<(queryOptions: unknown) => unknown>().mockResolvedValue(details);
        const prefetchInfiniteQuery = vi.fn<(queryOptions: unknown) => unknown>().mockResolvedValue(undefined);
        const result = await options.loader!({ context: { queryClient: { ensureQueryData, prefetchInfiniteQuery } }, params: { id: 1396 } });
        const keys = ensureQueryData.mock.calls.map(([ queryOptions ]) => (queryOptions as { queryKey: unknown[] }).queryKey);

        expect(keys).toContainEqual([ 'tmdb', 'media-details', { media: 'tv', id: 1396, locale: 'uk' } ]);
        expect(result).toBe(details);
    });
    // D2: деталі, тренди й відгуки — разом. Проміси тест резолвить сам: поки
    // жоден не завершився, `loader` уже мусить попросити всі три. Послідовні
    // `await` дали б тут лише перший виклик.
    test('asks for details, trending and reviews at once and returns the details', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await breakingBad();
        const release: (() => void)[] = [];
        const later = <T>(value: T) => new Promise<T>(resolve => {
            release.push(() => {
                resolve(value);
            });
        });
        const keyOf = (queryOptions: unknown) => (queryOptions as { queryKey: unknown[] }).queryKey;
        const ensureQueryData = vi.fn((queryOptions: unknown) => later(keyOf(queryOptions)[ 1 ] === 'media-details' ? details : {}));
        const prefetchInfiniteQuery = vi.fn((_queryOptions: unknown) => later(undefined));

        const result = options.loader!({ context: { queryClient: { ensureQueryData, prefetchInfiniteQuery } }, params: { id: 1396 } });

        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        expect(ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual(expect.arrayContaining([
            [ 'tmdb', 'media-details', { media: 'tv', id: 1396, locale: 'en' } ],
            [ 'tmdb', 'trending', { type: 'tv', time: 'day', page: 1, locale: 'en' } ]
        ]));
        expect(prefetchInfiniteQuery.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual([
            [ 'tmdb', 'reviews-infinite', { media: 'tv', id: 1396 } ]
        ]);

        release.forEach(resolve => {
            resolve();
        });

        expect(await result).toBe(details);
    });
});

describe('head', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('the title, the description and the poster preload come from loaderData', async () => {
        overwriteGetLocale(() => 'en');

        const details = await breakingBad();
        const result = head(details);
        const meta = result.meta ?? [];

        expect(meta.find(tag => 'title' in tag)?.title).toBe('Breaking Bad | Filmoteka');
        expect(meta.find(tag => tag.name === 'description')?.content).toContain('Breaking Bad');
        expect(result.links).toContainEqual(expect.objectContaining({
            rel: 'preload',
            as: 'image',
            imageSrcSet: expect.stringContaining(details.posterPath!),
            imageSizes: HERO_POSTER_SIZES,
            fetchPriority: 'high'
        }));
    });

    test('Ukrainian title', async () => {
        overwriteGetLocale(() => 'uk');

        const meta = head(await breakingBad('uk')).meta ?? [];

        expect(meta.find(tag => 'title' in tag)?.title).toBe('Пуститися берега | Фільмотека');
    });

    test('no poster — no preload', async () => {
        overwriteGetLocale(() => 'en');

        const result = head({ ...await breakingBad(), posterPath: null });

        expect(result.links ?? []).not.toContainEqual(expect.objectContaining({ rel: 'preload' }));
    });

    // `loader` кинув notFound() — `head` усе одно викликається, без даних.
    test('without loaderData it does not throw', () => {
        expect(() => head(undefined)).not.toThrow();
    });
});
