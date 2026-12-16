import { isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { loadMediaDetails } from '@/tmdb/media.server';
import type { MovieDetails } from '@/tmdb/schemas/media';

import { Route } from './$id';

// Червоні тести 👤-задачі 3.2 (page-movie-tv-details, D1; spec «Details
// addresses», «Details document»): опції роуту `/movies/$id` як чисті функції.
// Що роутер робить з ними сам (404 на SSR і при переході, `<title>` мовою
// запиту) — e2e у tests/e2e/details.spec.ts.
//
// Опції читаються через вузький тип нижче, а не через виведений тип
// `createFileRoute`: тест мусить компілюватися й до того, як роут їх отримає.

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
    head?: (opts: { loaderData?: MovieDetails }) => { meta?: Meta[], links?: Link[] }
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

function head(loaderData?: MovieDetails) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    return options.head!({ loaderData });
}

const fightClub = async () => await loadMediaDetails({ media: 'movie', id: 550, locale: 'en' }) as MovieDetails;

describe('params', () => {
    test('a TMDB id becomes a number', () => {
        expect(parse('550')).toEqual({ id: 550 });
    });

    // Одна адреса на фільм: без літер, нуля й ведучих нулів (D1).
    test.each([ 'abc', '0', '0550' ])('%j is not found', id => {
        expect(isNotFound(failureOf(() => parse(id))), 'params.parse throws notFound()').toBe(true);
    });

    test('stringify gives the id back for links', () => {
        expect(options.params?.stringify, 'params.stringify is defined').toBeTypeOf('function');
        expect(options.params!.stringify!({ id: 550 })).toEqual({ id: '550' });
    });
});

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('puts the movie details of the current language into the Query cache and returns them', async () => {
        overwriteGetLocale(() => 'uk');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await fightClub();
        const ensureQueryData = vi.fn<(queryOptions: unknown) => unknown>().mockResolvedValue(details);
        const prefetchInfiniteQuery = vi.fn<(queryOptions: unknown) => unknown>().mockResolvedValue(undefined);
        const result = await options.loader!({ context: { queryClient: { ensureQueryData, prefetchInfiniteQuery } }, params: { id: 550 } });
        const keys = ensureQueryData.mock.calls.map(([ queryOptions ]) => (queryOptions as { queryKey: unknown[] }).queryKey);

        expect(keys).toContainEqual([ 'tmdb', 'media-details', { media: 'movie', id: 550, locale: 'uk' } ]);
        expect(result).toBe(details);
    });
    // D2: деталі, тренди й відгуки — разом. Проміси тест резолвить сам: поки
    // жоден не завершився, `loader` уже мусить попросити всі три. Послідовні
    // `await` дали б тут лише перший виклик.
    test('asks for details, trending and reviews at once and returns the details', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await fightClub();
        const release: (() => void)[] = [];
        const later = <T>(value: T) => new Promise<T>(resolve => {
            release.push(() => {
                resolve(value);
            });
        });
        const keyOf = (queryOptions: unknown) => (queryOptions as { queryKey: unknown[] }).queryKey;
        const ensureQueryData = vi.fn((queryOptions: unknown) => later(keyOf(queryOptions)[ 1 ] === 'media-details' ? details : {}));
        const prefetchInfiniteQuery = vi.fn((_queryOptions: unknown) => later(undefined));

        const result = options.loader!({ context: { queryClient: { ensureQueryData, prefetchInfiniteQuery } }, params: { id: 550 } });

        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        expect(ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual(expect.arrayContaining([
            [ 'tmdb', 'media-details', { media: 'movie', id: 550, locale: 'en' } ],
            [ 'tmdb', 'trending', { type: 'movie', time: 'day', page: 1, locale: 'en' } ]
        ]));
        expect(prefetchInfiniteQuery.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual([
            [ 'tmdb', 'reviews-infinite', { media: 'movie', id: 550 } ]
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

        const details = await fightClub();
        const result = head(details);
        const meta = result.meta ?? [];

        expect(meta.find(tag => 'title' in tag)?.title).toBe('Fight Club | Filmoteka');
        expect(meta.find(tag => tag.name === 'description')?.content).toContain('Fight Club');
        expect(result.links).toContainEqual(expect.objectContaining({
            rel: 'preload',
            as: 'image',
            imageSrcSet: expect.stringContaining(details.posterPath!),
            imageSizes: HERO_POSTER_SIZES,
            fetchPriority: 'high'
        }));
    });

    test('no poster — no preload', async () => {
        overwriteGetLocale(() => 'en');

        const result = head({ ...await fightClub(), posterPath: null });

        expect(result.links ?? []).not.toContainEqual(expect.objectContaining({ rel: 'preload' }));
    });

    // `loader` кинув notFound() — `head` усе одно викликається, без даних.
    test('without loaderData it does not throw', () => {
        expect(() => head(undefined)).not.toThrow();
    });
});
