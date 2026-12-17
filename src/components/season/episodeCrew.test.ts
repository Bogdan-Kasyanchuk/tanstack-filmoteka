import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import type { CrewDepartment } from '@/tmdb/schemas/details';
import { episode } from '@/tmdb/schemas/tv';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';

import { episodeCrewRows, episodeKeyCrew } from './episodeCrew';

const pilot = episode('en').parse(readFixture('tv-1396-s1e1.en.json'));

function person(id: number, name: string, jobs: string[]) {
    return { key: `person-${ id }`, id, name, profilePath: null, jobs };
}

describe('episodeKeyCrew', () => {
    const original = getLocale;

    beforeEach(() => {
        overwriteGetLocale(() => 'en');
    });

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('Pilot: director, writer and director of photography, in board order', () => {
        expect(episodeKeyCrew(pilot.crew)).toEqual([
            { label: 'Directed by', names: 'Vince Gilligan' },
            { label: 'Written by', names: 'Vince Gilligan' },
            { label: 'Director of Photography', names: 'John Toll' }
        ]);
    });

    test('several people join with a comma, once each; Story is not «Written by»', () => {
        const crew: CrewDepartment[] = [
            { department: 'Writing', people: [ person(1, 'A', [ 'Teleplay', 'Writer' ]), person(2, 'B', [ 'Screenplay' ]), person(3, 'C', [ 'Story' ]) ] }
        ];

        expect(episodeKeyCrew(crew)).toEqual([ { label: 'Written by', names: 'A, B' } ]);
    });

    test('labels without people are left out', () => {
        expect(episodeKeyCrew([])).toEqual([]);
        expect(episodeKeyCrew([ { department: 'Editing', people: [ person(1, 'A', [ 'Editor' ]) ] } ])).toEqual([]);
    });

    test('in Ukrainian', () => {
        overwriteGetLocale(() => 'uk');

        expect(episodeKeyCrew(pilot.crew).map(entry => entry.label)).toEqual([ 'Режисер', 'Сценарій', 'Оператор-постановник' ]);
    });
});

describe('episodeCrewRows', () => {
    test('Pilot: one row per person, jobs from every department', () => {
        const rows = episodeCrewRows(pilot.crew);
        const gilligan = rows.filter(row => row.name === 'Vince Gilligan');

        expect(rows).toHaveLength(6);
        expect(gilligan).toHaveLength(1);
        expect(gilligan[ 0 ]!.jobs.sort()).toEqual([ 'Director', 'Writer' ]);
    });

    test('order is the first appearance of a person and of a job', () => {
        const crew: CrewDepartment[] = [
            { department: 'Directing', people: [ person(1, 'A', [ 'Director' ]), person(2, 'B', [ 'Assistant Director' ]) ] },
            { department: 'Writing', people: [ person(3, 'C', [ 'Writer' ]), person(1, 'A', [ 'Writer', 'Director' ]) ] }
        ];

        expect(episodeCrewRows(crew).map(row => [ row.name, row.jobs ])).toEqual([
            [ 'A', [ 'Director', 'Writer' ] ],
            [ 'B', [ 'Assistant Director' ] ],
            [ 'C', [ 'Writer' ] ]
        ]);
    });

    test('does not mutate the input', () => {
        const crew: CrewDepartment[] = [
            { department: 'Directing', people: [ person(1, 'A', [ 'Director' ]) ] },
            { department: 'Writing', people: [ person(1, 'A', [ 'Writer' ]) ] }
        ];

        episodeCrewRows(crew);

        expect(crew[ 0 ]!.people[ 0 ]!.jobs).toEqual([ 'Director' ]);
    });
});
