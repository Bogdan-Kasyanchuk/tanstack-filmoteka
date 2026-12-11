import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import { countryName, languageName } from '../intl.server';

import { type Media, mediaCard, pageOf } from './cards';
import {
    castRaw,
    crewRaw,
    externalIds,
    groupCrew,
    mergeCast,
    organizationRaw,
    socialLinks,
    toOrganization,
    translations,
    videoList,
    withEnglishFallback
} from './details';
import { date, positiveOrNull, score, text } from './primitives';

// Деталі фільму чи серіалу (design.md, D5) — один запит з
// `append_to_response=credits,external_ids,videos,recommendations,similar,translations`.
// Важкі `translations` і `similar` лишаються на сервері: з них беруться лише
// en-опис і ознака `hasSimilar` (O1).

export const MEDIA_DETAILS_APPEND = 'credits,external_ids,videos,recommendations,similar,translations';

function commonRaw(media: Media) {
    return z.object({
        id: z.number(),
        tagline: text,
        overview: text,
        poster_path: text,
        backdrop_path: text,
        vote_average: z.number().nullish(),
        vote_count: z.number().nullish(),
        adult: z.boolean().nullish(),
        genres: z.array(z.object({ name: text })),
        original_language: text,
        spoken_languages: z.array(z.object({ iso_639_1: z.string(), english_name: text, name: text })),
        production_countries: z.array(z.object({ iso_3166_1: z.string(), name: text })),
        origin_country: z.array(z.string()).nullish(),
        homepage: text,
        production_companies: z.array(organizationRaw),
        credits: z.object({ cast: z.array(castRaw), crew: z.array(crewRaw) }),
        external_ids: externalIds,
        videos: videoList,
        recommendations: pageOf(mediaCard(media)),
        similar: z.object({ total_results: z.number() }),
        translations
    });
}

type CommonRaw = z.output<ReturnType<typeof commonRaw>>;

function toCommon<TMedia extends Media>(media: TMedia, raw: CommonRaw, locale: Locale, title: string, releaseDate: string | null) {
    // Країни — з production_countries (є назва від TMDB на фолбек), а якщо
    // їх немає — з origin_country. Однаково для фільмів і серіалів (баг 6.2).
    const countries = raw.production_countries.length > 0
        ? raw.production_countries.map(country => countryName(country.iso_3166_1, locale, country.name))
        : (raw.origin_country ?? []).map(code => countryName(code, locale));

    return {
        media,
        id: raw.id,
        title,
        tagline: raw.tagline,
        overview: withEnglishFallback(raw.overview, locale, raw.translations?.overview),
        posterPath: raw.poster_path,
        backdropPath: raw.backdrop_path,
        date: releaseDate,
        score: score(raw.vote_average, raw.vote_count),
        voteCount: raw.vote_count ?? 0,
        adult: raw.adult ?? false,
        genres: raw.genres.flatMap(genre => genre.name ? [ genre.name ] : []),
        originalLanguage: raw.original_language ? languageName(raw.original_language, locale) : null,
        spokenLanguages: raw.spoken_languages.map(language => {
            return languageName(language.iso_639_1, locale, language.name ?? language.english_name);
        }),
        countries,
        homepage: raw.homepage,
        productionCompanies: raw.production_companies.map(company => toOrganization(company, locale)),
        socialLinks: socialLinks(raw.external_ids, 'title'),
        cast: mergeCast(raw.credits.cast),
        crew: groupCrew(raw.credits.crew),
        videos: raw.videos,
        recommendations: raw.recommendations,
        hasSimilar: raw.similar.total_results > 0
    };
}

export function movieDetails(locale: Locale) {
    return commonRaw('movie').extend({
        title: text,
        original_title: text,
        release_date: date,
        runtime: positiveOrNull,
        budget: positiveOrNull,
        revenue: positiveOrNull
    }).transform(raw => ({
        ...toCommon('movie', raw, locale, raw.title ?? raw.original_title ?? '', raw.release_date),
        runtime: raw.runtime,
        budget: raw.budget,
        revenue: raw.revenue
    }));
}

export function tvDetails(locale: Locale) {
    return commonRaw('tv').extend({
        name: text,
        original_name: text,
        first_air_date: date,
        last_air_date: date,
        number_of_seasons: z.number().nullish(),
        number_of_episodes: z.number().nullish(),
        type: text,
        created_by: z.array(z.object({ id: z.number(), name: text, original_name: text, profile_path: text })),
        networks: z.array(organizationRaw),
        seasons: z.array(z.object({
            season_number: z.number(),
            name: text,
            poster_path: text,
            air_date: date,
            episode_count: z.number().nullish(),
            vote_average: z.number().nullish()
        }))
    }).transform(raw => ({
        ...toCommon('tv', raw, locale, raw.name ?? raw.original_name ?? '', raw.first_air_date),
        lastAirDate: raw.last_air_date,
        numberOfSeasons: raw.number_of_seasons ?? null,
        numberOfEpisodes: raw.number_of_episodes ?? null,
        showType: raw.type,
        creators: raw.created_by.map(person => ({
            key: `person-${ person.id }`,
            id: person.id,
            name: person.name ?? person.original_name ?? '',
            profilePath: person.profile_path
        })),
        networks: raw.networks.map(network => toOrganization(network, locale)),
        seasons: raw.seasons.map(season => ({
            seasonNumber: season.season_number,
            name: season.name ?? '',
            posterPath: season.poster_path,
            date: season.air_date,
            episodeCount: season.episode_count ?? null,
            // у сезонів TMDB немає кількості голосів: 0 — «оцінки немає»
            score: season.vote_average && season.vote_average > 0 ? season.vote_average : null
        }))
    }));
}

export type MovieDetails = z.output<ReturnType<typeof movieDetails>>;
export type TvDetails = z.output<ReturnType<typeof tvDetails>>;
export type MediaDetails = MovieDetails | TvDetails;
