import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { episode } from '@/tmdb/schemas/tv';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';

import { episodeTabs } from './episodeTabList';

const pilot = episode('en').parse(readFixture('tv-1396-s1e1.en.json'));

describe('episodeTabs', () => {
    const original = getLocale;

    beforeEach(() => {
        overwriteGetLocale(() => 'en');
    });

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('Pilot: all three tabs; counts are Cast + Crew rows and stills + videos', () => {
        // 6 постійних + 17 гостей (без повторів) і 6 людей crew; 12 кадрів + 14 відео
        expect(episodeTabs(pilot)).toEqual([
            { id: 'overview', label: 'Overview', count: null },
            { id: 'people', label: 'Cast & crew', count: pilot.cast.length + 6 },
            { id: 'media', label: 'Media', count: 12 + 14 }
        ]);
    });

    test('no stills and no videos — no Media tab', () => {
        expect(episodeTabs({ ...pilot, stills: [], videos: [] }).map(tab => tab.id)).toEqual([ 'overview', 'people' ]);
    });

    test('stills alone or videos alone are enough for Media', () => {
        expect(episodeTabs({ ...pilot, stills: [] }).at(-1)).toMatchObject({ id: 'media', count: 14 });
        expect(episodeTabs({ ...pilot, videos: [] }).at(-1)).toMatchObject({ id: 'media', count: 12 });
    });

    test('no overview, key crew or links — no Overview tab; the first tab is Cast & crew', () => {
        const editorOnly = [ { department: 'Editing', people: [ { key: 'person-1', id: 1, name: 'A', profilePath: null, jobs: [ 'Editor' ] } ] } ];
        const tabs = episodeTabs({ ...pilot, overview: null, crew: editorOnly, socialLinks: [] });

        expect(tabs.map(tab => tab.id)).toEqual([ 'people', 'media' ]);
        expect(tabs[ 0 ]).toMatchObject({ id: 'people', count: pilot.cast.length + 1 });
    });

    test('any one of overview, key crew or links keeps Overview', () => {
        const empty = { ...pilot, overview: null, crew: [], socialLinks: [] };

        expect(episodeTabs({ ...empty, overview: 'Text' })[ 0 ]?.id).toBe('overview');
        expect(episodeTabs({ ...empty, crew: pilot.crew })[ 0 ]?.id).toBe('overview');
        expect(episodeTabs({ ...empty, socialLinks: pilot.socialLinks })[ 0 ]?.id).toBe('overview');
    });

    test('no people — no Cast & crew tab', () => {
        expect(episodeTabs({ ...pilot, cast: [], crew: [] }).map(tab => tab.id)).toEqual([ 'overview', 'media' ]);
    });

    test('an empty episode has no tabs', () => {
        expect(episodeTabs({ overview: null, crew: [], cast: [], stills: [], videos: [], socialLinks: [] })).toEqual([]);
    });
});
