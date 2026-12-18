import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { filmographyGroups } from './filmographyGroups';

// spec «Filmography by department»; page-person, D4 (баги 3.2, 5.5).

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

let person: Person;

beforeAll(async () => {
    person = await loadPerson({ id: 17288, locale: 'en' });
});

function summary(value: Pick<Person, 'department' | 'filmography'>) {
    return filmographyGroups(value).map(group => [ group.department, group.credits.length ]);
}

// Відділ crew з `count` тайтлів — з тих, що є у фікстурі.
function crew(department: string, count: number) {
    return { department, credits: person.filmography.crew[ 0 ]!.credits.slice(0, count) };
}

describe('filmographyGroups', () => {
    test('Michael Fassbender: Acting 86 and Production 15', () => {
        expect(summary(person)).toEqual([ [ 'Acting', 86 ], [ 'Production', 15 ] ]);
    });

    test('roles of a cast credit are characters, of a crew credit — jobs', () => {
        const [ acting, production ] = filmographyGroups(person);

        expect(acting!.credits.find(credit => credit.card.key === 'movie-1233575'))
            .toMatchObject({ kind: 'cast', roles: 'George Woodhouse', episodeCount: null });
        expect(production!.credits.find(credit => credit.card.key === 'movie-956262'))
            .toMatchObject({ kind: 'crew', roles: 'Executive Producer' });
    });

    test('several jobs in one title are one credit, joined by commas', () => {
        const credit = { ...person.filmography.crew[ 0 ]!.credits[ 0 ]!, jobs: [ 'Producer', 'Executive Producer' ] };
        const groups = filmographyGroups({ department: null, filmography: { cast: [], crew: [ { department: 'Production', credits: [ credit ] } ] } });

        expect(groups[ 0 ]!.credits).toHaveLength(1);
        expect(groups[ 0 ]!.credits[ 0 ]!.roles).toBe('Producer, Executive Producer');
    });

    test('the known-for department first, then Acting, then by the number of titles', () => {
        expect(summary({
            department: 'Directing',
            filmography: {
                cast: person.filmography.cast.slice(0, 2),
                crew: [ crew('Production', 9), crew('Writing', 5), crew('Directing', 3) ]
            }
        })).toEqual([ [ 'Directing', 3 ], [ 'Acting', 2 ], [ 'Production', 9 ], [ 'Writing', 5 ] ]);
    });

    test('no roles — no Acting; nothing at all — no groups', () => {
        expect(summary({ department: 'Acting', filmography: { cast: [], crew: [ crew('Directing', 1) ] } })).toEqual([ [ 'Directing', 1 ] ]);
        expect(summary({ department: 'Acting', filmography: { cast: [], crew: [] } })).toEqual([]);
    });
});
