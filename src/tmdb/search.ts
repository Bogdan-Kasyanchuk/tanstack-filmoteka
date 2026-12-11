import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { FRESHNESS } from './freshness';
import { locale, page } from './input';
import { loadSearch, loadSearchPreview } from './search.server';

// Порожній запит після обрізання пробілів відхиляється до звернення в TMDB.
const query = z.string().trim().min(1);

export const searchInput = z.object({
    type: z.enum([ 'multi', 'movie', 'tv', 'person' ]),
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
