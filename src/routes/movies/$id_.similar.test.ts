import { SearchParamError, isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { loadMediaDetails, loadSimilar } from '@/tmdb/media.server';
import type { MediaCard, Page } from '@/tmdb/schemas/cards';
import type { MovieDetails } from '@/tmdb/schemas/media';

import { Route } from './$id_.similar';

// Червоні тести 👤-задачі 4.2 (page-similar, D4, D5, D10; spec «Similar
// addresses», «Similar page not found», «Similar document»): опції роуту
// `/movies/$id_/similar` як чисті функції. Що роутер робить з ними сам (404 на
// SSR і при переході, `<title>` мовою запиту) — e2e у tests/e2e/similar.spec.ts.
//
// Опції читаються через вузький тип нижче, а не через виведений тип
// `createFileRoute`: тест мусить компілюватися й до того, як роут їх отримає.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

type Search = { page: number };

type Meta = { title?: string, name?: string, content?: string };

type QueryClientUnderTest = { ensureQueryData: (options: unknown) => unknown };

type RouteOptionsUnderTest = {
    params?: {
        parse?: (raw: { id: string }) => { id: number }
    },
    validateSearch?: unknown,
    onError?: (error: unknown) => void,
    loaderDeps?: (opts: { search: Search }) => unknown,
    loader?: (opts: { context: { queryClient: QueryClientUnderTest }, params: { id: number }, deps: Search }) => unknown,
    head?: (opts: { loaderData?: MovieDetails, match: { search: Search } }) => { meta?: Meta[] }
};

const options = Route.options as unknown as RouteOptionsUnderTest;

// Так само, як роутер (router-core, `validateSearch` у router.js): zod-схема
// — Standard Schema; помилка валідації — `SearchParamError`.
function validate(input: Record<string, unknown>) {
    const schema = options.validateSearch as {
        '~standard'?: { validate: (value: unknown) => { value?: unknown, issues?: unknown } }
    } | undefined;

    expect(schema?.[ '~standard' ], 'validateSearch is a zod schema').toBeDefined();

    const result = schema![ '~standard' ]!.validate(input);

    if (result.issues) {
        throw new SearchParamError('invalid search');
    }

    return result.value;
}

async function failureOf(run: () => unknown): Promise<unknown> {
    try {
        await run();
    } catch (error) {
        return error;
    }

    return undefined;
}

function head(loaderData: MovieDetails | undefined, page: number) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    const meta = options.head!({ loaderData, match: { search: { page } } }).meta ?? [];

    return {
        title: meta.find(tag => 'title' in tag)?.title,
        description: meta.find(tag => tag.name === 'description')?.content
    };
}

const fightClub = async (locale: 'en' | 'uk' = 'en') => await loadMediaDetails({ media: 'movie', id: 550, locale }) as MovieDetails;

const similarOf = (page: number, locale: 'en' | 'uk' = 'en') => loadSimilar({ media: 'movie', id: 550, page, locale });

const keyOf = (queryOptions: unknown) => (queryOptions as { queryKey: unknown[] }).queryKey;

// Підставний `ensureQueryData`: за ключем віддає деталі чи сторінку схожих.
// Server fn у Vitest не працюють, тому дані — з `load*` на MSW (як у
// `movies/$id.test.ts`).
function queryClientWith(details: MovieDetails, similar: Page<MediaCard>) {
    return {
        ensureQueryData: vi.fn((queryOptions: unknown) => Promise.resolve(keyOf(queryOptions)[ 1 ] === 'media-details' ? details : similar))
    };
}

describe('params', () => {
    // Те саме, що на деталях: заглушка вже це вміє, тест — щоб не загубилося.
    test('a TMDB id becomes a number; abc is not found', async () => {
        expect(options.params?.parse, 'params.parse is defined').toBeTypeOf('function');
        expect(options.params!.parse!({ id: '550' })).toEqual({ id: 550 });
        expect(isNotFound(await failureOf(() => options.params!.parse!({ id: 'abc' })))).toBe(true);
    });
});

describe('validateSearch', () => {
    test('defaults: the first page', () => {
        expect(validate({})).toEqual({ page: 1 });
    });

    test('a page in range passes', () => {
        expect(validate({ page: 2 })).toEqual({ page: 2 });
    });

    // Роутер розбирає `?page=2` у число, `?page=abc` лишає рядком.
    test.each([
        [ 'page is not a number', { page: 'abc' } ],
        [ 'page 0', { page: 0 } ],
        [ 'page past 500', { page: 501 } ]
    ])('%s is rejected', (_, input) => {
        expect(() => validate(input)).toThrow(SearchParamError);
    });

    test('an unknown key is dropped', () => {
        expect(validate({ type: 'popular' })).toEqual({ page: 1 });
    });
});

describe('onError', () => {
    test('an invalid search is not found', async () => {
        expect(options.onError, 'onError is defined').toBeTypeOf('function');
        expect(isNotFound(await failureOf(() => options.onError!(new SearchParamError('invalid search')))), 'onError throws notFound()').toBe(true);
    });
});

describe('loaderDeps', () => {
    test('exactly what the loader reads: page', () => {
        expect(options.loaderDeps, 'loaderDeps is defined').toBeTypeOf('function');
        expect(options.loaderDeps!({ search: { page: 3 } })).toEqual({ page: 3 });
    });
});

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    // D4: деталі й схожі — разом. Проміси тест відпускає сам: поки жоден не
    // завершився, `loader` уже мусить попросити обидва. Послідовні `await`
    // дали б тут лише перший виклик.
    test('asks for the details and the similar page at once', async () => {
        overwriteGetLocale(() => 'uk');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await fightClub('uk');
        const similar = await similarOf(2, 'uk');
        const release: (() => void)[] = [];
        const ensureQueryData = vi.fn((queryOptions: unknown) => new Promise(resolve => {
            release.push(() => {
                resolve(keyOf(queryOptions)[ 1 ] === 'media-details' ? details : similar);
            });
        }));

        const result = options.loader!({ context: { queryClient: { ensureQueryData } }, params: { id: 550 }, deps: { page: 2 } });

        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        expect(ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual(expect.arrayContaining([
            [ 'tmdb', 'media-details', { media: 'movie', id: 550, locale: 'uk' } ],
            [ 'tmdb', 'similar', { media: 'movie', id: 550, page: 2, locale: 'uk' } ]
        ]));

        release.forEach(resolve => {
            resolve();
        });

        expect(await result).toBe(details);
    });

    test('returns the details — head needs the title', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const details = await fightClub();
        const queryClient = queryClientWith(details, await similarOf(1));

        expect(await options.loader!({ context: { queryClient }, params: { id: 550 }, deps: { page: 1 } })).toBe(details);
    });

    // spec «Title without similar»: та сама ознака, за якою деталі ховають
    // кнопку Similar.
    test('a title without similar is not found', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const queryClient = queryClientWith({ ...await fightClub(), hasSimilar: false }, await similarOf(1));
        const failure = await failureOf(() => options.loader!({ context: { queryClient }, params: { id: 550 }, deps: { page: 1 } }));

        expect(isNotFound(failure), 'loader throws notFound()').toBe(true);
    });

    // Страховка D4: `append_to_response` каже «є», а ендпоінт дав порожньо.
    test('an empty first page of similar is not found', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const queryClient = queryClientWith(await fightClub(), { page: 1, results: [], totalPages: 0, totalResults: 0 } as unknown as Page<MediaCard>);
        const failure = await failureOf(() => options.loader!({ context: { queryClient }, params: { id: 550 }, deps: { page: 1 } }));

        expect(isNotFound(failure), 'loader throws notFound()').toBe(true);
    });
});

describe('head', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('a page past the first', async () => {
        overwriteGetLocale(() => 'en');

        expect(head(await fightClub(), 2)).toEqual({
            title: 'Similar movies: Fight Club, page 2 | Filmoteka',
            description: 'Similar movies to Fight Club.'
        });
    });

    test('page 1 — without «page»', async () => {
        overwriteGetLocale(() => 'en');

        expect(head(await fightClub(), 1).title).toBe('Similar movies: Fight Club | Filmoteka');
    });

    test('in Ukrainian', async () => {
        overwriteGetLocale(() => 'uk');

        expect(head(await fightClub('uk'), 1)).toEqual({
            title: 'Схожі фільми: Бійцівський клуб | Фільмотека',
            description: 'Схожі фільми на Бійцівський клуб.'
        });
    });

    // `loader` кинув notFound() — `head` усе одно викликається, без даних.
    test('without loaderData it gives nothing and does not throw', () => {
        expect(options.head, 'head is defined').toBeTypeOf('function');
        expect(options.head!({ loaderData: undefined, match: { search: { page: 1 } } })).toEqual({});
    });
});
