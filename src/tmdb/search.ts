import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { locale, page } from './input';
import { loadSearch, loadSearchPreview } from './search.server';

export type { SearchCount, SearchPreview } from './search.server';

// Спільний для входу server fn і схеми search роуту `/search` (зміна search, D2).
export const SEARCH_TYPES = [ 'multi', 'movie', 'tv', 'person' ] as const;

export type SearchType = typeof SEARCH_TYPES[ number ];

// Порожній запит після обрізання пробілів відхиляється до звернення в TMDB.
const query = z.string().check(z.trim(), z.minLength(1));

export const searchInput = z.object({
    type: z.enum(SEARCH_TYPES),
    query,
    adult: z.boolean(),
    page,
    locale
});

export type SearchInput = z.infer<typeof searchInput>;

export const getSearch = createServerFn()
    .validator(searchInput)
    .handler(({ data }) => loadSearch(data));

export const searchQueryOptions = (input: SearchInput) => queryOptions({
    queryKey: [ 'tmdb', 'search', input ],
    queryFn: ({ signal }) => getSearch({ data: input, signal }),
    staleTime: FRESHNESS.search.staleTime
});

export const searchPreviewInput = z.object({
    query,
    adult: z.boolean(),
    locale
});

export type SearchPreviewInput = z.infer<typeof searchPreviewInput>;

export const getSearchPreview = createServerFn()
    .validator(searchPreviewInput)
    .handler(({ data }) => loadSearchPreview(data));

export const searchPreviewQueryOptions = (input: SearchPreviewInput) => queryOptions({
    queryKey: [ 'tmdb', 'search-preview', input ],
    queryFn: ({ signal }) => getSearchPreview({ data: input, signal }),
    staleTime: FRESHNESS.search.staleTime
});
