import { afterEach, describe, expect, test, vi } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { Route } from './index';

// Результати `/search/` (зміна search, D3; spec «Search page without a query»,
// «Search page document»).

type Search = { query: string, type: string, adult: boolean, page: number };
type Meta = { title?: string, name?: string, content?: string };

const options = Route.options as unknown as {
    loaderDeps: (opts: { search: Search }) => unknown,
    loader: (opts: { context: { queryClient: { ensureQueryData: (options: unknown) => unknown } }, deps: Search }) => unknown,
    head: (opts: { match: { search: Search } }) => { meta: Meta[] }
};

const original = getLocale;

afterEach(() => {
    overwriteGetLocale(original);
});

function search(patch: Partial<Search> = {}): Search {
    return { query: 'the', type: 'multi', adult: false, page: 1, ...patch };
}

async function loadWith(deps: Search) {
    const ensureQueryData = vi.fn<(options: unknown) => unknown>().mockResolvedValue({ results: [] });

    await options.loader({ context: { queryClient: { ensureQueryData } }, deps });

    return ensureQueryData.mock.calls.map(call => (call[ 0 ] as { queryKey: unknown }).queryKey);
}

test('loaderDeps: the whole search state', () => {
    const state = search({ type: 'movie', adult: true, page: 2 });

    expect(options.loaderDeps({ search: state })).toEqual(state);
});

describe('loader', () => {
    test.each([ 'en', 'uk' ] as const)('caches the results in the language of the page: %s', async locale => {
        overwriteGetLocale(() => locale);

        expect(await loadWith(search({ type: 'movie', adult: true, page: 2 }))).toEqual([
            [ 'tmdb', 'search', { query: 'the', type: 'movie', adult: true, page: 2, locale } ]
        ]);
    });

    test.each([ '', 'it' ])('query %j asks for nothing', async query => {
        expect(await loadWith(search({ query }))).toEqual([]);
    });
});

describe('head', () => {
    function metaOf(state: Search, locale: 'en' | 'uk') {
        overwriteGetLocale(() => locale);

        const { meta } = options.head({ match: { search: state } });

        return {
            title: meta.find(tag => 'title' in tag)?.title,
            description: meta.find(tag => tag.name === 'description')?.content
        };
    }

    test.each([
        [ search({ query: '' }), 'en', 'Search | Filmoteka' ],
        [ search({ query: 'it', type: 'movie', page: 3 }), 'en', 'Search | Filmoteka' ],
        [ search(), 'en', 'Results for “the” | Filmoteka' ],
        [ search({ type: 'movie', page: 2 }), 'en', 'Results for “the”: Movies, page 2 | Filmoteka' ],
        [ search({ query: '' }), 'uk', 'Пошук | Фільмотека' ],
        [ search({ type: 'movie', page: 2 }), 'uk', 'Результати для «the»: Фільми, сторінка 2 | Фільмотека' ]
    ] as const)('%j in %s → %s', (state, locale, title) => {
        expect(metaOf(state, locale).title).toBe(title);
    });

    test('the description', () => {
        expect(metaOf(search(), 'en').description).toBe('Search movies, tv shows, actors and film crew members of films and tv shows.');
    });
});
