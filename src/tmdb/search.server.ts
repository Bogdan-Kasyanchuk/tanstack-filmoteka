import { cacheFor } from './cache.server';
import { fetchTmdb } from './fetch.server';
import { type Card, type MediaCard, type Page, type PersonCard, card, ensurePageInRange, mediaCard, pageOf, personCard } from './schemas/cards';
import type { SearchInput, SearchPreviewInput } from './search';

const SEARCH_ITEM = {
    multi: card,
    movie: mediaCard('movie'),
    tv: mediaCard('tv'),
    person: personCard
} as const;

export async function loadSearch(input: SearchInput): Promise<Page<Card>> {
    const result = await fetchTmdb(`search/${ input.type }`, {
        schema: pageOf(SEARCH_ITEM[ input.type ]),
        locale: input.locale,
        params: { query: input.query, include_adult: input.adult, page: input.page }
    });

    // Сторінка 50 при трьох — «не знайдено»; порожня перша — чесний порожній результат.
    ensurePageInRange(result, input.page);
    cacheFor('search');

    return result;
}

// Скільки карток кожного типу в попапі (Open Question design.md: попап може змінити).
export const PREVIEW_SIZE = 5;

// TMDB не рахує понад 10 000 результатів: на межі лічильник неповний — «10 000+».
export const TMDB_RESULTS_CAP = 10_000;

export type SearchCount = {
    total: number,
    capped: boolean
};

export type SearchPreview = {
    groups: {
        movie: MediaCard[],
        tv: MediaCard[],
        person: PersonCard[]
    },
    counts: Record<'movie' | 'tv' | 'person' | 'all', SearchCount>
};

function countOf(page: Page<unknown>): SearchCount {
    return { total: page.totalResults, capped: page.totalResults >= TMDB_RESULTS_CAP };
}

// Три запити паралельно замість multi: multi не дає лічильників за типами,
// а таби попапу показують саме їх (рішення погоджене 2026-12-11, design.md, Risks).
export async function loadSearchPreview(input: SearchPreviewInput): Promise<SearchPreview> {
    const params = { query: input.query, include_adult: input.adult, page: 1 };
    const [ movie, tv, person ] = await Promise.all([
        fetchTmdb('search/movie', { schema: pageOf(mediaCard('movie')), locale: input.locale, params }),
        fetchTmdb('search/tv', { schema: pageOf(mediaCard('tv')), locale: input.locale, params }),
        fetchTmdb('search/person', { schema: pageOf(personCard), locale: input.locale, params })
    ]);
    const counts = { movie: countOf(movie), tv: countOf(tv), person: countOf(person) };

    cacheFor('search');

    return {
        groups: {
            movie: movie.results.slice(0, PREVIEW_SIZE),
            tv: tv.results.slice(0, PREVIEW_SIZE),
            person: person.results.slice(0, PREVIEW_SIZE)
        },
        counts: {
            ...counts,
            all: {
                total: counts.movie.total + counts.tv.total + counts.person.total,
                capped: counts.movie.capped || counts.tv.capped || counts.person.capped
            }
        }
    };
}
