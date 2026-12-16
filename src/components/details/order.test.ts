import { describe, expect, test, vi } from 'vitest';

import { loadMediaDetails } from '@/tmdb/media.server';
import type { CrewDepartment } from '@/tmdb/schemas/details';
import type { MovieDetails, TvDetails } from '@/tmdb/schemas/media';

import { orderDepartments } from './orderDepartments';
import { orderSeasons } from './orderSeasons';

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

function department(name: string, people = 1): CrewDepartment {
    return {
        department: name,
        people: Array.from({ length: people }, (_, index) => {
            return { key: `person-${ index }`, id: index, name: `P${ index }`, profilePath: null, jobs: [] };
        })
    };
}

describe('orderSeasons', () => {
    test('Specials go last, numbered seasons in order (1396)', async () => {
        const show = await loadMediaDetails({ media: 'tv', id: 1396, locale: 'en' }) as TvDetails;

        expect(show.seasons[ 0 ]!.seasonNumber).toBe(0);
        expect(orderSeasons(show.seasons).map(season => season.name))
            .toEqual([ 'Season 1', 'Season 2', 'Season 3', 'Season 4', 'Season 5', 'Specials' ]);
    });

    test('the input is not changed', () => {
        const seasons = [ { seasonNumber: 0 }, { seasonNumber: 1 } ] as TvDetails[ 'seasons' ];

        orderSeasons(seasons);

        expect(seasons.map(season => season.seasonNumber)).toEqual([ 0, 1 ]);
    });
});

describe('orderDepartments', () => {
    test('Directing, Writing, Production first, the rest as they came (550)', async () => {
        const movie = await loadMediaDetails({ media: 'movie', id: 550, locale: 'en' }) as MovieDetails;
        const names = orderDepartments(movie.crew).map(item => item.department);

        expect(names.slice(0, 3)).toEqual([ 'Directing', 'Writing', 'Production' ]);
        expect(names.slice(3)).toEqual(
            movie.crew.map(item => item.department).filter(name => ![ 'Directing', 'Writing', 'Production' ].includes(name))
        );
    });

    test('a missing leading department is skipped', () => {
        const crew = [ department('Sound', 5), department('Production', 2), department('Art', 1) ];

        expect(orderDepartments(crew).map(item => item.department)).toEqual([ 'Production', 'Sound', 'Art' ]);
    });

    test('no crew — an empty list', () => {
        expect(orderDepartments([])).toEqual([]);
    });
});
