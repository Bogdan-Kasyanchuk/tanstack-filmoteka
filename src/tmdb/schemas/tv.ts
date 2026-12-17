import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import {
    type CastMember,
    castRaw,
    crewRaw,
    externalIds,
    groupCrew,
    mergeCast,
    photoRaw,
    socialLinks,
    toPhoto,
    translations,
    videoList,
    withEnglishFallback
} from './details';
import { date, positiveOrNull, score, text } from './primitives';

// Сезон і епізод (design.md, D5). Картка епізоду в сезоні — без опису, crew
// і гостей: вона їх не показує, а модалка бере повний епізод з getEpisode.

const episodeCardRaw = z.object({
    season_number: z.number(),
    episode_number: z.number(),
    name: text,
    still_path: text,
    air_date: date,
    runtime: positiveOrNull,
    vote_average: z.number().nullish(),
    vote_count: z.number().nullish(),
    episode_type: text
});

function toEpisodeCard(raw: z.output<typeof episodeCardRaw>) {
    return {
        key: `episode-${ raw.season_number }-${ raw.episode_number }`,
        seasonNumber: raw.season_number,
        number: raw.episode_number,
        name: raw.name ?? '',
        stillPath: raw.still_path,
        date: raw.air_date,
        runtime: raw.runtime,
        score: score(raw.vote_average, raw.vote_count),
        voteCount: raw.vote_count ?? 0,
        episodeType: raw.episode_type
    };
}

export type EpisodeCard = ReturnType<typeof toEpisodeCard>;

export const seasonRaw = z.object({
    name: text,
    overview: text,
    poster_path: text,
    air_date: date,
    season_number: z.number(),
    vote_average: z.number().nullish(),
    episodes: z.array(episodeCardRaw)
});

const showWithSeasonRaw = z.object({
    id: z.number(),
    name: text,
    original_name: text,
    first_air_date: date,
    // фон hero сезону (D9): той самий запит, без деталей шоу
    backdrop_path: text,
    // неіснуючий сезон TMDB віддає як 200 без ключа — тому необов'язковий
    season: seasonRaw.nullish()
});

// `tv/{id}?append_to_response=season/{n}`: шоу й сезон одним запитом (O4).
// Ключ сезону динамічний (`season/1`) — preprocess переносить його в поле
// `season`, щоб сама схема лишалася статичною й типізованою.
export function showWithSeason(seasonNumber: number) {
    return z.preprocess(input => {
        return input !== null && typeof input === 'object'
            ? { ...input, season: (input as Record<string, unknown>)[ `season/${ seasonNumber }` ] }
            : input;
    }, showWithSeasonRaw).transform(raw => ({
        show: {
            id: raw.id,
            title: raw.name ?? raw.original_name ?? '',
            year: raw.first_air_date ? Number(raw.first_air_date.slice(0, 4)) : null,
            backdropPath: raw.backdrop_path
        },
        season: raw.season ?? null
    }));
}

export function toSeason(show: { id: number, title: string, year: number | null, backdropPath: string | null }, raw: z.output<typeof seasonRaw>, overview: string | null) {
    return {
        show,
        name: raw.name ?? '',
        overview,
        posterPath: raw.poster_path,
        date: raw.air_date,
        seasonNumber: raw.season_number,
        // у сезону TMDB немає кількості голосів: 0 — «оцінки немає»
        score: raw.vote_average && raw.vote_average > 0 ? raw.vote_average : null,
        episodes: raw.episodes.map(toEpisodeCard)
    };
}

export type Season = ReturnType<typeof toSeason>;

export const EPISODE_APPEND = 'credits,external_ids,images,videos,translations';

export type EpisodeCastMember = CastMember & {
    guest: boolean
};

// Повний епізод для модалки: Overview / Cast & crew / Media.
export function episode(locale: Locale) {
    return episodeCardRaw.extend({
        overview: text,
        credits: z.object({
            cast: z.array(castRaw),
            crew: z.array(crewRaw),
            guest_stars: z.array(castRaw)
        }),
        external_ids: externalIds,
        images: z.object({ stills: z.array(photoRaw) }),
        videos: videoList,
        translations
    }).transform(raw => {
        const regular = mergeCast(raw.credits.cast);
        const regularKeys = new Set(regular.map(member => member.key));
        // Постійний каст і гості разом, гості позначені. Хто є в обох — постійний.
        const cast: EpisodeCastMember[] = [
            ...regular.map(member => ({ ...member, guest: false })),
            ...mergeCast(raw.credits.guest_stars)
                .filter(member => !regularKeys.has(member.key))
                .map(member => ({ ...member, guest: true }))
        ];

        return {
            ...toEpisodeCard(raw),
            overview: withEnglishFallback(raw.overview, locale, raw.translations?.overview),
            crew: groupCrew(raw.credits.crew),
            cast,
            stills: raw.images.stills.map(toPhoto),
            videos: raw.videos,
            // в епізоду з мереж є лише IMDb і Wikidata
            socialLinks: socialLinks(raw.external_ids, 'title')
        };
    });
}

export type Episode = z.output<ReturnType<typeof episode>>;
