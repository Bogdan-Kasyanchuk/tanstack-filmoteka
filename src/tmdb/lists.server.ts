import type { Locale } from '@/lib/locale';

import { cacheFor } from './cache.server';
import { fetchTmdb } from './fetch.server';
import type { HomeHeroInput, MediaListInput, PeopleListInput, TrendingInput } from './lists';
import { type Card, type Page, card, ensurePageInRange, mediaCard, pageOf, personCard } from './schemas/cards';
import { type HeroItem, genreList, heroItemRaw } from './schemas/hero';

export async function loadMediaList(input: MediaListInput) {
    const result = await fetchTmdb(`${ input.media }/${ input.type }`, {
        schema: pageOf(mediaCard(input.media)),
        locale: input.locale,
        // TV-списки рахуються в київському поясі (баг 6.4); undefined fetchTmdb пропускає.
        params: { page: input.page, timezone: input.media === 'tv' ? 'Europe/Kyiv' : undefined }
    });

    ensurePageInRange(result, input.page);
    cacheFor('list');

    return result;
}

// `all` — змішані картки за `media_type`; вужчі типи — свої схеми, бо TMDB
// там не завжди дає `media_type`, а тип і так відомий з запиту.
const TRENDING_ITEM = {
    all: card,
    movie: mediaCard('movie'),
    tv: mediaCard('tv'),
    person: personCard
} as const;

export async function loadTrending(input: TrendingInput): Promise<Page<Card>> {
    const result = await fetchTmdb(`trending/${ input.type }/${ input.time }`, {
        schema: pageOf(TRENDING_ITEM[ input.type ]),
        locale: input.locale,
        params: { page: input.page }
    });

    ensurePageInRange(result, input.page);
    cacheFor('list');

    return result;
}

export async function loadPeopleList(input: PeopleListInput) {
    const result = await fetchTmdb('person/popular', {
        schema: pageOf(personCard),
        locale: input.locale,
        params: { page: input.page }
    });

    ensurePageInRange(result, input.page);
    cacheFor('list');

    return result;
}

// Жанри майже не змінюються, а потрібні hero на кожному запиті головної.
// Кеш у пам'яті модуля на добу для кожної мови (design.md, D6): дані не
// персональні, тож спільний кеш між запитами тут безпечний. Зберігається
// проміс — паралельні запити на холодному старті не дублюють звернення.
const GENRES_TTL_MS = 24 * 60 * 60 * 1000;
const genreCache = new Map<Locale, { expires: number, names: Promise<Map<number, string>> }>();

function genreNames(locale: Locale) {
    const cached = genreCache.get(locale);

    if (cached && cached.expires > Date.now()) {
        return cached.names;
    }

    const names = fetchTmdb('genre/movie/list', { schema: genreList, locale });

    genreCache.set(locale, { expires: Date.now() + GENRES_TTL_MS, names });
    // Невдалий запит не кешується: наступний виклик спробує знову.
    names.catch(() => {
        genreCache.delete(locale);
    });

    return names;
}

const heroPage = pageOf(heroItemRaw);

export async function loadHomeHero(input: HomeHeroInput): Promise<HeroItem[]> {
    const [ popular, genres ] = await Promise.all([
        fetchTmdb('movie/popular', { schema: heroPage, locale: input.locale, params: { page: 1 } }),
        genreNames(input.locale)
    ]);

    let items = popular.results;

    // en-фолбек опису (баг 6.1): лише коли в uk хоч один опис порожній —
    // тоді один додатковий запит того самого списку англійською.
    if (input.locale !== 'en' && items.some(item => item.overview === null)) {
        const english = await fetchTmdb('movie/popular', { schema: heroPage, locale: 'en', params: { page: 1 } });
        const overviews = new Map(english.results.map(item => [ item.key, item.overview ]));

        items = items.map(item => item.overview === null ? { ...item, overview: overviews.get(item.key) ?? null } : item);
    }

    cacheFor('list');

    return items.map(({ genreIds, ...item }) => ({
        ...item,
        genres: genreIds.flatMap(id => {
            const name = genres.get(id);

            return name ? [ name ] : [];
        })
    }));
}
