import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import { type MediaCard, movieCardRaw, toMovieCard, toTvCard, tvCardRaw } from './cards';
import {
    CHARACTER_SEPARATOR,
    externalIds,
    photoRaw,
    socialLinks,
    toPhoto,
    translations,
    withEnglishFallback
} from './details';
import { date, text } from './primitives';

// Людина з фільмографією, галереєю й соцмережами (design.md, D5, D7).
// Один запит: `append_to_response=combined_credits,external_ids,images,translations`.

export const PERSON_APPEND = 'combined_credits,external_ids,images,translations';

const creditExtra = {
    character: text,
    job: text,
    department: text,
    episode_count: z.number().nullish(),
    // дата першої участі людини в шоу — точніша за старт шоу (баг 5.5)
    first_credit_air_date: date
};

const creditRaw = z.discriminatedUnion('media_type', [
    movieCardRaw.extend({ media_type: z.literal('movie'), ...creditExtra }),
    tvCardRaw.extend({ media_type: z.literal('tv'), ...creditExtra })
]).transform(raw => {
    const card: MediaCard = raw.media_type === 'movie'
        ? toMovieCard(raw)
        : { ...toTvCard(raw), date: raw.first_credit_air_date ?? raw.first_air_date };

    return {
        card,
        character: raw.character,
        job: raw.job,
        department: raw.department ?? 'Crew',
        episodeCount: raw.media_type === 'tv' ? raw.episode_count ?? null : null
    };
});

type RawCredit = z.output<typeof creditRaw>;

export type CastCredit = MediaCard & {
    // усі персонажі в тайтлі через « / »
    character: string | null,
    // TV-роль: скільки епізодів, коли TMDB знає
    episodeCount: number | null
};

export type CrewCredit = MediaCard & {
    jobs: string[],
    episodeCount: number | null
};

export type Filmography = {
    cast: CastCredit[],
    crew: { department: string, credits: CrewCredit[] }[]
};

function addEpisodes(total: number | null, count: number | null) {
    return count === null ? total : (total ?? 0) + count;
}

// Новіші вгорі, без дати — в кінці (design.md, D7).
function byDateDesc(a: { date: string | null }, b: { date: string | null }) {
    return (b.date ?? '').localeCompare(a.date ?? '');
}

// Фільмографія без дублів (баги 3.2, 5.5): у касті тайтл один раз з усіма
// персонажами; у crew — групи за відділом, у групі тайтл один раз з усіма посадами.
function filmography(cast: RawCredit[], crew: RawCredit[]): Filmography {
    const castCredits = new Map<string, CastCredit & { characters: string[] }>();

    for (const credit of cast) {
        const existing = castCredits.get(credit.card.key);
        const entry = existing ?? { ...credit.card, character: null, characters: [], episodeCount: null };

        if (credit.character && !entry.characters.includes(credit.character)) {
            entry.characters.push(credit.character);
        }

        entry.episodeCount = addEpisodes(entry.episodeCount, credit.episodeCount);
        castCredits.set(credit.card.key, entry);
    }

    const departments = new Map<string, Map<string, CrewCredit>>();

    for (const credit of crew) {
        let credits = departments.get(credit.department);

        if (!credits) {
            credits = new Map();
            departments.set(credit.department, credits);
        }

        const entry = credits.get(credit.card.key) ?? { ...credit.card, jobs: [], episodeCount: null };

        if (credit.job && !entry.jobs.includes(credit.job)) {
            entry.jobs.push(credit.job);
        }

        entry.episodeCount = addEpisodes(entry.episodeCount, credit.episodeCount);
        credits.set(credit.card.key, entry);
    }

    return {
        cast: [ ...castCredits.values() ]
            .map(({ characters, ...credit }) => ({
                ...credit,
                character: characters.length > 0 ? characters.join(CHARACTER_SEPARATOR) : null
            }))
            .sort(byDateDesc),
        crew: [ ...departments ]
            .map(([ department, credits ]) => ({ department, credits: [ ...credits.values() ].sort(byDateDesc) }))
            .sort((a, b) => b.credits.length - a.credits.length)
    };
}

export function person(locale: Locale) {
    return z.object({
        id: z.number(),
        name: text,
        known_for_department: text,
        biography: text,
        birthday: date,
        deathday: date,
        place_of_birth: text,
        also_known_as: z.array(z.string()).nullish(),
        profile_path: text,
        adult: z.boolean().nullish(),
        homepage: text,
        external_ids: externalIds,
        images: z.object({ profiles: z.array(photoRaw) }),
        combined_credits: z.object({ cast: z.array(creditRaw), crew: z.array(creditRaw) }),
        translations
    }).transform(raw => ({
        id: raw.id,
        name: raw.name ?? '',
        department: raw.known_for_department,
        biography: withEnglishFallback(raw.biography, locale, raw.translations?.biography),
        birthday: raw.birthday,
        deathday: raw.deathday,
        placeOfBirth: raw.place_of_birth,
        alsoKnownAs: raw.also_known_as ?? [],
        profilePath: raw.profile_path,
        adult: raw.adult ?? false,
        homepage: raw.homepage,
        socialLinks: socialLinks(raw.external_ids, 'name'),
        // фото з голосами: сторінка Person показує їх (дошка Person)
        photos: raw.images.profiles.map(toPhoto),
        filmography: filmography(raw.combined_credits.cast, raw.combined_credits.crew)
    }));
}

export type Person = z.output<ReturnType<typeof person>>;
