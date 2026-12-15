import { SearchParamError, isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { Route } from './index';

// Червоні тести 👤-задачі 5.2 (page-lists, D2–D5): опції роуту `/movies/`
// як чисті функції. Скільки роутер вміє сам — перевіряє e2e
// (tests/e2e/lists.spec.ts); тут — лише те, що пише роут.
//
// Опції читаються через вузький тип нижче, а не через виведений тип
// `createFileRoute`: тест мусить компілюватися і до того, як роут їх отримає.

type Search = { type: string, page: number };

type Meta = { title?: string, name?: string, content?: string };

type RouteOptionsUnderTest = {
    validateSearch?: unknown,
    onError?: (error: unknown) => void,
    loaderDeps?: (opts: { search: Search }) => unknown,
    loader?: (opts: { context: { queryClient: { ensureQueryData: (options: unknown) => unknown } }, deps: unknown }) => unknown,
    head?: (opts: { match: { search: Search } }) => { meta?: Meta[] }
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

function metaOf(search: Search) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    const meta = options.head!({ match: { search } }).meta ?? [];

    return {
        title: meta.find(tag => 'title' in tag)?.title,
        description: meta.find(tag => tag.name === 'description')?.content
    };
}

describe('validateSearch', () => {
    test('defaults: the first page of «Now playing»', () => {
        expect(validate({})).toEqual({ type: 'now_playing', page: 1 });
    });

    test('a known list and page pass', () => {
        expect(validate({ type: 'popular', page: 2 })).toEqual({ type: 'popular', page: 2 });
    });

    // Роутер розбирає `?type=550` у число, `?page=abc` лишає рядком.
    test.each([
        [ 'an unknown type', { type: 550 } ],
        [ 'a path in type', { type: '550/similar' } ],
        [ 'a TV list type', { type: 'airing_today' } ],
        [ 'page is not a number', { page: 'abc' } ],
        [ 'page 0', { page: 0 } ],
        [ 'page past 500', { page: 501 } ],
        [ 'a fractional page', { page: 1.5 } ]
    ])('%s is rejected', (_, input) => {
        expect(() => validate(input)).toThrow(SearchParamError);
    });

    test('an unknown key is dropped', () => {
        expect(validate({ foo: 1 })).toEqual({ type: 'now_playing', page: 1 });
    });
});

describe('onError', () => {
    test('an invalid search is not found', () => {
        expect(options.onError, 'onError is defined').toBeTypeOf('function');

        let caught: unknown;

        try {
            options.onError!(new SearchParamError('invalid search'));
        } catch (error) {
            caught = error;
        }

        expect(isNotFound(caught), 'onError throws notFound()').toBe(true);
    });

    // Помилки даних (TMDB, мережа) — справа сторінки помилки, а не 404.
    test('other errors pass through unchanged', () => {
        expect(options.onError, 'onError is defined').toBeTypeOf('function');
        expect(() => {
            options.onError!(new Error('TMDB is down'));
        }).not.toThrow();
    });
});

describe('loaderDeps', () => {
    test('exactly what the loader reads: type and page', () => {
        expect(options.loaderDeps, 'loaderDeps is defined').toBeTypeOf('function');
        expect(options.loaderDeps!({ search: { type: 'popular', page: 2 } })).toEqual({ type: 'popular', page: 2 });
    });
});

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    async function loadWith(deps: Search) {
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const ensureQueryData = vi.fn<(queryOptions: unknown) => unknown>().mockResolvedValue({ results: [] });

        await options.loader!({ context: { queryClient: { ensureQueryData } }, deps });

        expect(ensureQueryData).toHaveBeenCalledTimes(1);

        return ensureQueryData.mock.calls[ 0 ]![ 0 ] as { queryKey: unknown[] };
    }

    test('puts the movie list of the deps into the Query cache', async () => {
        overwriteGetLocale(() => 'en');

        const queryOptions = await loadWith({ type: 'popular', page: 2 });

        expect(queryOptions.queryKey).toEqual([ 'tmdb', 'media-list', { media: 'movie', type: 'popular', page: 2, locale: 'en' } ]);
    });

    // Мова — у момент виклику: один модуль роуту обслуговує запити обома мовами.
    test('takes the language of the current request', async () => {
        overwriteGetLocale(() => 'uk');

        const queryOptions = await loadWith({ type: 'top_rated', page: 1 });

        expect(queryOptions.queryKey).toEqual([ 'tmdb', 'media-list', { media: 'movie', type: 'top_rated', page: 1, locale: 'uk' } ]);
    });
});

describe('head', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('a filtered page past the first', () => {
        overwriteGetLocale(() => 'en');

        expect(metaOf({ type: 'top_rated', page: 2 })).toEqual({
            title: 'Movies: Top rated, page 2 | Filmoteka',
            description: 'Movies with a top rating'
        });
    });

    test('the default list, page 1', () => {
        overwriteGetLocale(() => 'en');

        expect(metaOf({ type: 'now_playing', page: 1 })).toEqual({
            title: 'Movies: Now playing | Filmoteka',
            description: 'Movies that are currently in theatres'
        });
    });

    test('in Ukrainian', () => {
        overwriteGetLocale(() => 'uk');

        expect(metaOf({ type: 'popular', page: 3 })).toEqual({
            title: 'Фільми: Популярні, сторінка 3 | Фільмотека',
            description: 'Популярні фільми'
        });
    });
});
