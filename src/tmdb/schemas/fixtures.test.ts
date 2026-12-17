import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import { fixtureManifest, readFixture } from '../../../tests/fixtures/tmdb/lookup';

import { card, mediaCard, pageOf, personCard } from './cards';
import { translations } from './details';
import { genreList, heroItemRaw } from './hero';
import { movieDetails, tvDetails } from './media';
import { organization } from './organization';
import { person } from './person';
import { review } from './reviews';
import { episode, showWithSeason } from './tv';

// Дрейф TMDB: після `node --env-file=.env scripts/record-tmdb-fixtures.ts`
// кожна свіжа відповідь має пройти ту схему, якою її розбирає застосунок.
// Падіння тут — сигнал, що TMDB змінив форму поля, ще до того, як зламається сторінка.

// Назва фікстури (без мови) → схеми, що її читають. Нова фікстура без
// запису тут — теж падіння: інакше її дрейф ніхто б не перевіряв.
const SCHEMAS: Record<string, (locale: Locale) => z.ZodType[]> = {
    'movie-550': locale => [ movieDetails(locale) ],
    'movie-550-recommendations-p2': () => [ pageOf(mediaCard('movie')) ],
    'movie-550-similar-p1': () => [ pageOf(mediaCard('movie')) ],
    'movie-550-similar-p2': () => [ pageOf(mediaCard('movie')) ],
    'movie-550-reviews': () => [ pageOf(review) ],
    'tv-1396': locale => [ tvDetails(locale) ],
    'tv-1396-reviews': () => [ pageOf(review) ],
    'tv-1396-similar-p1': () => [ pageOf(mediaCard('tv')) ],
    'tv-1396-season-1': () => [ showWithSeason(1).refine(result => result.season !== null, 'season/1 is missing') ],
    'tv-1396-season-1-translations': () => [ translations ],
    'tv-1396-s1e1': locale => [ episode(locale) ],
    'tv-1396-s1e2': locale => [ episode(locale) ],
    'person-17288': locale => [ person(locale) ],
    'company-508': locale => [ organization('company', locale) ],
    'network-174': locale => [ organization('network', locale) ],
    'movie-popular': () => [ pageOf(mediaCard('movie')), pageOf(heroItemRaw) ],
    'movie-now-playing': () => [ pageOf(mediaCard('movie')) ],
    'tv-popular': () => [ pageOf(mediaCard('tv')) ],
    'tv-airing-today': () => [ pageOf(mediaCard('tv')) ],
    'person-popular': () => [ pageOf(personCard) ],
    'trending-all-day': () => [ pageOf(card) ],
    'trending-all-week': () => [ pageOf(card) ],
    'trending-person-day': () => [ pageOf(personCard) ],
    'trending-movie-day': () => [ pageOf(mediaCard('movie')) ],
    'trending-tv-day': () => [ pageOf(mediaCard('tv')) ],
    'search-multi': () => [ pageOf(card) ],
    'search-movie': () => [ pageOf(mediaCard('movie')) ],
    'search-tv': () => [ pageOf(mediaCard('tv')) ],
    'search-person': () => [ pageOf(personCard) ],
    'genre-movie-list': () => [ genreList ]
};

const LANGUAGES: Record<string, Locale> = { 'en-US': 'en', 'uk-UA': 'uk' };

describe.each(fixtureManifest())('$file', entry => {
    const name = entry.file.replace(/(\.(en|uk))?\.json$/, '');

    test('passes the schemas that read it', () => {
        const schemas = SCHEMAS[ name ];

        expect(schemas, `no schema for fixture "${ name }" — add it to SCHEMAS`).toBeDefined();

        const locale = LANGUAGES[ entry.params.language ?? 'en-US' ] ?? 'en';

        for (const schema of schemas!(locale)) {
            const result = schema.safeParse(readFixture(entry.file));

            expect(result.success, result.success ? '' : z.prettifyError(result.error)).toBe(true);
        }
    });
});
