import { notFound } from '@tanstack/react-router';
import { z } from 'zod';

import { MAX_PAGE } from '../input';

import { date, score, text } from './primitives';

// Картки списків і сторінки (design.md, D5, D7). Схема описує лише поля,
// що йдуть у view model: решту (`genre_ids`, `popularity`, `original_*`…)
// z.object відкидає ще до кешу й HTML (O1).

export type Media = 'movie' | 'tv';

// Ключ — тип + id: фільм і серіал з однаковим id не збігаються (баг 3.1).
export function cardKey(media: Media | 'person', id: number) {
    return `${ media }-${ id }`;
}

// Поля назви й дати в TMDB звуться по-різному для фільмів і серіалів.
// Сирі схеми й перетворення експортовані для розширених карток (hero,
// фільмографія): ті додають свої поля, а спільні беруть звідси.
export const movieCardRaw = z.object({
    id: z.number(),
    title: text,
    original_title: text,
    poster_path: text,
    release_date: date,
    vote_average: z.number().nullish(),
    vote_count: z.number().nullish(),
    adult: z.boolean().nullish()
});

export const tvCardRaw = z.object({
    id: z.number(),
    name: text,
    original_name: text,
    poster_path: text,
    first_air_date: date,
    vote_average: z.number().nullish(),
    vote_count: z.number().nullish(),
    adult: z.boolean().nullish()
});

type CardFields = {
    id: number,
    title: string | null,
    originalTitle: string | null,
    posterPath: string | null,
    date: string | null,
    voteAverage: number | null | undefined,
    voteCount: number | null | undefined,
    adult: boolean | null | undefined
};

function toMediaCard<TMedia extends Media>(media: TMedia, raw: CardFields) {
    return {
        key: cardKey(media, raw.id),
        media,
        id: raw.id,
        // Локалізована назва, а за її відсутності — оригінальна.
        title: raw.title ?? raw.originalTitle ?? '',
        posterPath: raw.posterPath,
        date: raw.date,
        score: score(raw.voteAverage, raw.voteCount),
        voteCount: raw.voteCount ?? 0,
        adult: raw.adult ?? false
    };
}

export function toMovieCard(raw: z.output<typeof movieCardRaw>) {
    return toMediaCard('movie', {
        id: raw.id,
        title: raw.title,
        originalTitle: raw.original_title,
        posterPath: raw.poster_path,
        date: raw.release_date,
        voteAverage: raw.vote_average,
        voteCount: raw.vote_count,
        adult: raw.adult
    });
}

export function toTvCard(raw: z.output<typeof tvCardRaw>) {
    return toMediaCard('tv', {
        id: raw.id,
        title: raw.name,
        originalTitle: raw.original_name,
        posterPath: raw.poster_path,
        date: raw.first_air_date,
        voteAverage: raw.vote_average,
        voteCount: raw.vote_count,
        adult: raw.adult
    });
}

export const personCardRaw = z.object({
    id: z.number(),
    name: text,
    original_name: text,
    profile_path: text,
    known_for_department: text,
    adult: z.boolean().nullish()
});

export function toPersonCard(raw: z.output<typeof personCardRaw>) {
    return {
        key: cardKey('person', raw.id),
        media: 'person' as const,
        id: raw.id,
        name: raw.name ?? raw.original_name ?? '',
        profilePath: raw.profile_path,
        department: raw.known_for_department,
        adult: raw.adult ?? false
    };
}

const movieCard = movieCardRaw.transform(toMovieCard);
const tvCard = tvCardRaw.transform(toTvCard);

export function mediaCard<TMedia extends Media>(media: TMedia): TMedia extends 'movie' ? typeof movieCard : typeof tvCard;
export function mediaCard(media: Media) {
    return media === 'movie' ? movieCard : tvCard;
}

export const personCard = personCardRaw.transform(toPersonCard);

// Змішані списки (тренди `all`, пошук `multi`): тип запису — у `media_type`.
export const card = z.discriminatedUnion('media_type', [
    movieCardRaw.extend({ media_type: z.literal('movie') }),
    tvCardRaw.extend({ media_type: z.literal('tv') }),
    personCardRaw.extend({ media_type: z.literal('person') })
]).transform(raw => {
    switch (raw.media_type) {
        case 'movie':
            return toMovieCard(raw);
        case 'tv':
            return toTvCard(raw);
        case 'person':
            return toPersonCard(raw);
    }
});

export type MediaCard = z.output<typeof movieCard> | z.output<typeof tvCard>;
export type PersonCard = z.output<typeof personCard>;
export type Card = z.output<typeof card>;

export type Page<TItem> = {
    page: number,
    totalPages: number,
    totalResults: number,
    results: TItem[]
};

export function pageOf<TItem extends z.ZodType<{ key: string }>>(item: TItem) {
    return z.object({
        page: z.number(),
        total_pages: z.number(),
        total_results: z.number(),
        results: z.array(item)
    }).transform((raw): Page<z.output<TItem>> => ({
        page: raw.page,
        // TMDB пише в `total_pages` і 1001, але сторінок понад MAX_PAGE не віддає.
        totalPages: Math.min(raw.total_pages, MAX_PAGE),
        totalResults: raw.total_results,
        results: uniqueByKey(raw.results)
    }));
}

// TMDB часом повторює запис у межах відповіді (на межі сторінок, у multi).
// Лишається перший — порядок списку зберігається.
function uniqueByKey<TItem extends { key: string }>(items: TItem[]) {
    const seen = new Set<string>();

    return items.filter(item => {
        if (seen.has(item.key)) {
            return false;
        }

        seen.add(item.key);

        return true;
    });
}

// Сторінка за межами результатів — «не знайдено», а не порожній список.
// Порожня перша сторінка — чесний порожній результат (design.md, D8).
export function ensurePageInRange(result: Page<unknown>, requestedPage: number) {
    if (requestedPage > 1 && result.results.length === 0) {
        throw notFound();
    }
}
