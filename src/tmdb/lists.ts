import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { FRESHNESS } from './freshness';
import { locale, page } from './input';
import { loadHomeHero, loadMediaList, loadPeopleList, loadTrending } from './lists.server';

export const mediaListInput = z.discriminatedUnion('media', [
    z.object({
        media: z.literal('movie'),
        type: z.enum([ 'now_playing', 'popular', 'top_rated', 'upcoming' ]),
        page,
        locale
    }),
    z.object({
        media: z.literal('tv'),
        type: z.enum([ 'airing_today', 'on_the_air', 'popular', 'top_rated' ]),
        page,
        locale
    })
]);

export type MediaListInput = z.infer<typeof mediaListInput>;

export const getMediaList = createServerFn()
    .validator(mediaListInput)
    .handler(({ data }) => loadMediaList(data));

export const mediaListQueryOptions = (input: MediaListInput) => queryOptions({
    queryKey: [ 'tmdb', 'media-list', input ],
    // signal: Query скасовує запит браузер → сервер, коли він більше не потрібен.
    queryFn: ({ signal }) => getMediaList({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});
export const trendingInput = z.object({
    type: z.enum([ 'all', 'movie', 'tv', 'person' ]),
    time: z.enum([ 'day', 'week' ]),
    page,
    locale
});

export type TrendingInput = z.infer<typeof trendingInput>;

export const getTrending = createServerFn()
    .validator(trendingInput)
    .handler(({ data }) => loadTrending(data));

// Головна й /trending/day p1 кличуть це з однаковим входом і ділять запис кешу (O6).
export const trendingQueryOptions = (input: TrendingInput) => queryOptions({
    queryKey: [ 'tmdb', 'trending', input ],
    queryFn: ({ signal }) => getTrending({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});

export const peopleListInput = z.object({
    page,
    locale
});

export type PeopleListInput = z.infer<typeof peopleListInput>;

export const getPeopleList = createServerFn()
    .validator(peopleListInput)
    .handler(({ data }) => loadPeopleList(data));

export const peopleListQueryOptions = (input: PeopleListInput) => queryOptions({
    queryKey: [ 'tmdb', 'people-list', input ],
    queryFn: ({ signal }) => getPeopleList({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});

export const homeHeroInput = z.object({
    locale
});

export type HomeHeroInput = z.infer<typeof homeHeroInput>;

export const getHomeHero = createServerFn()
    .validator(homeHeroInput)
    .handler(({ data }) => loadHomeHero(data));

export const homeHeroQueryOptions = (input: HomeHeroInput) => queryOptions({
    queryKey: [ 'tmdb', 'home-hero', input ],
    queryFn: ({ signal }) => getHomeHero({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});
