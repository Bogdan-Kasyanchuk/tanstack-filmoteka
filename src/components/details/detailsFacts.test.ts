import { describe, expect, test, vi } from 'vitest';

import { loadMediaDetails } from '@/tmdb/media.server';
import type { TvDetails } from '@/tmdb/schemas/media';

import { detailsFacts } from './detailsFacts';

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

async function facts(media: 'movie' | 'tv', id: number, locale: 'en' | 'uk') {
    return detailsFacts(await loadMediaDetails({ media, id, locale }), locale);
}

describe('detailsFacts', () => {
    test('movie 550 in English', async () => {
        expect(await facts('movie', 550, 'en')).toEqual([
            { key: 'release', label: 'Release', value: 'October 15, 1999' },
            { key: 'original-language', label: 'Original language', value: 'English' },
            { key: 'budget', label: 'Budget', value: '$63,000,000' },
            { key: 'revenue', label: 'Revenue', value: '$100,853,753' },
            { key: 'spoken-languages', label: 'Spoken languages', value: 'English' },
            { key: 'countries', label: 'Countries', value: 'Germany • United States' },
            { key: 'website', label: 'WebSite', href: 'https://www.20thcenturystudios.com/movies/fight-club', wide: true }
        ]);
    });

    test('movie 550 in Ukrainian: no homepage — no WebSite', async () => {
        const rows = await facts('movie', 550, 'uk');

        expect(rows.map(row => row.label)).toEqual([ 'Дата виходу', 'Мова оригіналу', 'Бюджет', 'Дохід', 'Мови', 'Країни' ]);
        expect(rows.find(row => row.key === 'countries')).toEqual({ key: 'countries', label: 'Країни', value: 'Німеччина • Сполучені Штати' });
        expect(rows.find(row => row.key === 'release')).toMatchObject({ value: '15 жовтня 1999 р.' });
    });

    test('TV 1396 in English', async () => {
        expect(await facts('tv', 1396, 'en')).toEqual([
            { key: 'first-air-date', label: 'First air date', value: 'January 20, 2008' },
            { key: 'last-air-date', label: 'Last air date', value: 'September 29, 2013' },
            { key: 'type', label: 'Type', value: 'Scripted' },
            { key: 'original-language', label: 'Original language', value: 'English' },
            { key: 'spoken-languages', label: 'Spoken languages', value: 'English • German • Spanish' },
            { key: 'countries', label: 'Countries', value: 'United States' },
            { key: 'website', label: 'WebSite', href: 'https://www.sonypictures.com/tv/breakingbad', wide: true }
        ]);
    });

    test('TV 1396 in Ukrainian: the show type is translated', async () => {
        const rows = await facts('tv', 1396, 'uk');

        expect(rows.find(row => row.key === 'type')).toEqual({ key: 'type', label: 'Тип', value: 'Ігровий' });
        expect(rows.find(row => row.key === 'spoken-languages')).toMatchObject({ value: 'англійська • німецька • іспанська' });
    });

    test('unknown type, language, dates and money give no rows', async () => {
        const show = await loadMediaDetails({ media: 'tv', id: 1396, locale: 'en' }) as TvDetails;
        const rows = detailsFacts({
            ...show,
            showType: null,
            originalLanguage: null,
            date: null,
            lastAirDate: null,
            spokenLanguages: [],
            countries: [],
            homepage: null
        }, 'en');

        expect(rows).toEqual([]);
    });

    test('an unknown show type is shown as TMDB gives it', async () => {
        const show = await loadMediaDetails({ media: 'tv', id: 1396, locale: 'en' }) as TvDetails;

        expect(detailsFacts({ ...show, showType: 'Anthology' }, 'uk').find(row => row.key === 'type'))
            .toMatchObject({ value: 'Anthology' });
    });
});
