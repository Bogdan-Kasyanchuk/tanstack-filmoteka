import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import { countryName } from '../intl.server';

import { score, text } from './primitives';

// Спільні частини сторінок деталей (design.md, D5, D7): credits зі злиттям,
// відео, соцмережі, en-переклад, організації. Їх ділять медіа, сезон,
// епізод і людина.

// ── Credits ─────────────────────────────────────────────────────────────

export const castRaw = z.object({
    id: z.number(),
    name: text,
    original_name: text,
    profile_path: text,
    character: text
});

export const crewRaw = z.object({
    id: z.number(),
    name: text,
    original_name: text,
    profile_path: text,
    department: text,
    job: text
});

export type CastMember = {
    key: string,
    id: number,
    name: string,
    profilePath: string | null,
    // усі персонажі людини в тайтлі через « / »
    character: string | null
};

export type CrewPerson = {
    key: string,
    id: number,
    name: string,
    profilePath: string | null,
    jobs: string[]
};

export type CrewDepartment = {
    department: string,
    people: CrewPerson[]
};

function personKey(id: number) {
    return `person-${ id }`;
}

function personName(raw: { name: string | null, original_name: string | null }) {
    return raw.name ?? raw.original_name ?? '';
}

export const CHARACTER_SEPARATOR = ' / ';

// Каст тайтлу: людина один раз, усі її персонажі разом. Порядок — як у TMDB
// (за `order`), за першою появою людини.
export function mergeCast(cast: z.output<typeof castRaw>[]): CastMember[] {
    const people = new Map<string, CastMember & { characters: string[] }>();

    for (const member of cast) {
        const key = personKey(member.id);
        let person = people.get(key);

        if (!person) {
            person = { key, id: member.id, name: personName(member), profilePath: member.profile_path, character: null, characters: [] };
            people.set(key, person);
        }

        if (member.character && !person.characters.includes(member.character)) {
            person.characters.push(member.character);
        }
    }

    return [ ...people.values() ].map(({ characters, ...person }) => ({
        ...person,
        character: characters.length > 0 ? characters.join(CHARACTER_SEPARATOR) : null
    }));
}

// Crew тайтлу (баги 3.2, 5.5): групи за справжнім відділом, у відділі людина
// один раз з усіма посадами. Не обрізається (правка дизайну 9.12). Відділи —
// за кількістю людей; що піднімати вгору (Directing, Writing), вирішує сторінка.
export function groupCrew(crew: z.output<typeof crewRaw>[]): CrewDepartment[] {
    const departments = new Map<string, Map<string, CrewPerson>>();

    for (const member of crew) {
        const department = member.department ?? 'Crew';
        const key = personKey(member.id);
        let people = departments.get(department);

        if (!people) {
            people = new Map();
            departments.set(department, people);
        }

        let person = people.get(key);

        if (!person) {
            person = { key, id: member.id, name: personName(member), profilePath: member.profile_path, jobs: [] };
            people.set(key, person);
        }

        if (member.job && !person.jobs.includes(member.job)) {
            person.jobs.push(member.job);
        }
    }

    return [ ...departments ]
        .map(([ department, people ]) => ({ department, people: [ ...people.values() ] }))
        .sort((a, b) => b.people.length - a.people.length);
}

// ── Відео ───────────────────────────────────────────────────────────────

export type Video = {
    // ключ YouTube
    key: string,
    name: string,
    type: string,
    publishedAt: string | null
};

const VIDEO_TYPE_ORDER = [ 'Trailer', 'Teaser', 'Clip' ];

function videoRank(type: string) {
    const index = VIDEO_TYPE_ORDER.indexOf(type);

    return index === -1 ? VIDEO_TYPE_ORDER.length : index;
}

// Лише YouTube (інших плеєрів немає). Порядок: Trailer → Teaser → Clip →
// решта, усередині типу — новіші вище, без дати — в кінці (design.md, D5).
export const videoList = z.object({
    results: z.array(z.object({
        key: z.string(),
        name: text,
        site: z.string(),
        type: z.string(),
        published_at: text
    }))
}).transform((raw): Video[] => raw.results
    .filter(video => video.site === 'YouTube')
    .map(video => ({ key: video.key, name: video.name ?? '', type: video.type, publishedAt: video.published_at }))
    .sort((a, b) => {
        return videoRank(a.type) - videoRank(b.type)
            || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
    }));

// ── Соцмережі ───────────────────────────────────────────────────────────

export type SocialLink = {
    provider: 'imdb' | 'wikidata' | 'facebook' | 'instagram' | 'x' | 'tiktok' | 'youtube',
    url: string
};

export const externalIds = z.object({
    imdb_id: text,
    wikidata_id: text,
    facebook_id: text,
    instagram_id: text,
    twitter_id: text,
    tiktok_id: text,
    youtube_id: text
});

// Готові URL, щоб сторінка не знала форматів посилань кожної мережі.
// IMDb розрізняє тайтли (`/title/tt…`) і людей (`/name/nm…`).
export function socialLinks(ids: z.output<typeof externalIds>, imdbKind: 'title' | 'name'): SocialLink[] {
    const links: [SocialLink[ 'provider' ], string | null, (id: string) => string][] = [
        [ 'imdb', ids.imdb_id, id => `https://www.imdb.com/${ imdbKind }/${ id }` ],
        [ 'wikidata', ids.wikidata_id, id => `https://www.wikidata.org/wiki/${ id }` ],
        [ 'facebook', ids.facebook_id, id => `https://www.facebook.com/${ id }` ],
        [ 'instagram', ids.instagram_id, id => `https://www.instagram.com/${ id }` ],
        [ 'x', ids.twitter_id, id => `https://x.com/${ id }` ],
        [ 'tiktok', ids.tiktok_id, id => `https://www.tiktok.com/@${ id }` ],
        [ 'youtube', ids.youtube_id, id => `https://www.youtube.com/${ id }` ]
    ];

    return links.flatMap(([ provider, id, url ]) => id ? [ { provider, url: url(id) } ] : []);
}

// ── Переклади й en-фолбек (баг 6.1) ─────────────────────────────────────

// `append_to_response=translations`: шукаємо англійський текст для порожнього
// українського. Поля різні в різних ресурсів, тож усі необов'язкові.
export const translations = z.object({
    translations: z.array(z.object({
        iso_639_1: z.string(),
        iso_3166_1: z.string().nullish(),
        data: z.object({
            overview: text,
            biography: text
        }).nullish()
    }))
}).transform(raw => {
    const english = raw.translations.filter(translation => translation.iso_639_1 === 'en');

    // Кілька англійських (US, GB…) — беремо US, інакше першу.
    return (english.find(translation => translation.iso_3166_1 === 'US') ?? english[ 0 ])?.data ?? null;
});

// Англійський текст підставляється лише не в `en` і лише замість порожнього.
export function withEnglishFallback(value: string | null, locale: Locale, english: string | null | undefined) {
    return value === null && locale !== 'en' ? english ?? null : value;
}

// ── Організації (компанії й мережі в деталях) ──────────────────────────

export const organizationRaw = z.object({
    id: z.number(),
    name: text,
    logo_path: text,
    origin_country: text
});

export function toOrganization(raw: z.output<typeof organizationRaw>, locale: Locale) {
    return {
        id: raw.id,
        name: raw.name ?? '',
        logoPath: raw.logo_path,
        country: raw.origin_country ? countryName(raw.origin_country, locale) : null
    };
}

export type OrganizationRef = ReturnType<typeof toOrganization>;

// ── Фото (галерея людини, кадри епізоду) ────────────────────────────────

export const photoRaw = z.object({
    file_path: z.string(),
    width: z.number(),
    height: z.number(),
    vote_average: z.number().nullish(),
    vote_count: z.number().nullish()
});

export function toPhoto(raw: z.output<typeof photoRaw>) {
    return {
        path: raw.file_path,
        width: raw.width,
        height: raw.height,
        score: score(raw.vote_average, raw.vote_count),
        voteCount: raw.vote_count ?? 0
    };
}

export type Photo = ReturnType<typeof toPhoto>;
