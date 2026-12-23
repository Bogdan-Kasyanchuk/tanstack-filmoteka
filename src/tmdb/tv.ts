import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { id, locale, seasonNumber } from './input';
import { loadEpisode, loadSeason } from './tv.server';

export const seasonInput = z.object({
    id,
    season: seasonNumber,
    locale
});

export type SeasonInput = z.infer<typeof seasonInput>;

export const getSeason = createServerFn()
    .validator(seasonInput)
    .handler(({ data }) => loadSeason(data));

export const seasonQueryOptions = (input: SeasonInput) => queryOptions({
    queryKey: [ 'tmdb', 'season', input ],
    queryFn: ({ signal }) => getSeason({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});

export const episodeInput = z.object({
    id,
    season: seasonNumber,
    episode: z.int().check(z.positive()),
    locale
});

export type EpisodeInput = z.infer<typeof episodeInput>;

export const getEpisode = createServerFn()
    .validator(episodeInput)
    .handler(({ data }) => loadEpisode(data));

export const episodeQueryOptions = (input: EpisodeInput) => queryOptions({
    queryKey: [ 'tmdb', 'episode', input ],
    queryFn: ({ signal }) => getEpisode({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});
