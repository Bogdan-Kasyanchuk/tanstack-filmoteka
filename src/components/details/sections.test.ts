import { describe, expect, test, vi } from 'vitest';

import { loadMediaDetails } from '@/tmdb/media.server';
import type { MovieDetails, TvDetails } from '@/tmdb/schemas/media';

import { detailsSections } from './sections';

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

const movie = async () => await loadMediaDetails({ media: 'movie', id: 550, locale: 'en' }) as MovieDetails;
const show = async () => await loadMediaDetails({ media: 'tv', id: 1396, locale: 'en' }) as TvDetails;

describe('detailsSections', () => {
    test('movie 550: Cast first, no Seasons or Networks, companies before Recommendations', async () => {
        const sections = detailsSections(await movie(), null);

        expect(sections.map(section => section.id)).toEqual([ 'cast', 'crew', 'videos', 'companies', 'recommendations' ]);
        expect(sections.find(section => section.id === 'companies')).toEqual({ id: 'companies', label: 'Production companies', count: 5 });
        expect(sections.find(section => section.id === 'cast')!.count).toBe(75);
        expect(sections.find(section => section.id === 'videos')!.count).toBe(3);
    });

    test('TV 1396: Seasons first with 6, Networks before Production companies', async () => {
        const sections = detailsSections(await show(), null);

        expect(sections.map(section => section.id)).toEqual([ 'seasons', 'cast', 'crew', 'videos', 'networks', 'companies', 'recommendations' ]);
        expect(sections[ 0 ]).toEqual({ id: 'seasons', label: 'Seasons', count: 6 });
        expect(sections.find(section => section.id === 'networks')).toEqual({ id: 'networks', label: 'Networks', count: 1 });
    });

    test('Recommendations have no counter', async () => {
        expect(detailsSections(await movie(), null).find(section => section.id === 'recommendations'))
            .toEqual({ id: 'recommendations', label: 'Recommendations', count: null });
    });

    test('Crew counts a person in two departments once', async () => {
        const details = await movie();
        const person = { key: 'person-7467', id: 7467, name: 'David Fincher', profilePath: null };
        const crew = [
            { department: 'Directing', people: [ { ...person, jobs: [ 'Director' ] } ] },
            { department: 'Writing', people: [ { ...person, jobs: [ 'Screenplay' ] } ] }
        ];

        expect(detailsSections({ ...details, crew }, null).find(section => section.id === 'crew')!.count).toBe(1);
    });

    test('reviews total gives the last item; null — no Reviews', async () => {
        const details = await movie();

        expect(detailsSections(details, 14).at(-1)).toEqual({ id: 'reviews', label: 'Reviews', count: 14 });
        expect(detailsSections(details, null).some(section => section.id === 'reviews')).toBe(false);
    });

    test('an empty section has no item', async () => {
        const details = await movie();
        const ids = detailsSections({ ...details, videos: [], cast: [], productionCompanies: [] }, null).map(section => section.id);

        expect(ids).toEqual([ 'crew', 'recommendations' ]);
    });
});
