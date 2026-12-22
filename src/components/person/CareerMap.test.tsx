import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import CareerMap from './CareerMap';
import { filmographyGroups } from './filmographyGroups';

// spec person-page «Career map», «Career map departments»;
// 3d-person-constellation, D9.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let person: Person;

beforeAll(async () => {
    person = await loadPerson({ id: 17288, locale: 'en' });
});

// Місце 3D-сцени: у jsdom немає ні `matchMedia`, ні `IntersectionObserver`.
beforeEach(() => {
    stubIntersectionObserver();
    stubMatchMedia();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function renderMap(filmography = person.filmography, url = '/people/17288') {
    return renderAtUrl(
        <CareerMap
            groups={ filmographyGroups({ ...person, filmography }) }
            title={ <h2>Filmography</h2> }
        />,
        url
    );
}

const map = () => screen.getByRole('img');
const stars = () => map().querySelectorAll('[data-stars] circle');
const tabs = () => screen.queryByRole('group', { name: 'Career map department' });

describe('CareerMap', () => {
    test('the first department: one image that says what is on it', async () => {
        await renderMap();

        expect(stars()).toHaveLength(75);
        expect(map()).toHaveAccessibleName('Career map: Acting, 75 titles, 2001–2026');
        expect(screen.getByRole('heading')).toHaveTextContent('Filmography');
    });

    test('the image name in Ukrainian', async () => {
        await renderMap(undefined, '/uk/people/17288');

        expect(map()).toHaveAccessibleName('Карта кар’єри: Акторська гра, 75 робіт, 2001–2026');
    });

    test('another department: its stars, its name, the same address', async () => {
        const { router } = await renderMap();
        const buttons = within(tabs()!).getAllByRole('button');

        expect(buttons.map(button => button.textContent)).toEqual([ 'Acting', 'Production' ]);
        expect(buttons.map(button => button.getAttribute('aria-pressed'))).toEqual([ 'true', 'false' ]);

        fireEvent.click(buttons[ 1 ]!);

        expect(buttons.map(button => button.getAttribute('aria-pressed'))).toEqual([ 'false', 'true' ]);
        expect(stars()).toHaveLength(11);
        expect(map()).toHaveAccessibleName(/^Career map: Production, 11 titles, /);
        expect(router.state.location.href).toBe('/people/17288');
    });

    test('one department with a map: no tabs', async () => {
        const [ production ] = person.filmography.crew;

        await renderMap({ ...person.filmography, crew: [ { ...production!, credits: production!.credits.slice(0, 2) } ] });

        expect(stars()).toHaveLength(75);
        expect(tabs()).toBeNull();
    });

    test('titles of one year: no range', async () => {
        const cast = person.filmography.cast.filter(({ date, score }) => score !== null && date?.startsWith('2011'));

        await renderMap({ cast, crew: [] });

        expect(map()).toHaveAccessibleName(`Career map: Acting, ${ cast.length } titles, 2011`);
    });

    test('too few titles: only the title of the section', async () => {
        await renderMap({ cast: person.filmography.cast.filter(({ score }) => score !== null).slice(0, 2), crew: [] });

        expect(screen.queryByRole('img')).toBeNull();
        expect(tabs()).toBeNull();
        expect(screen.getByRole('heading')).toBeInTheDocument();
    });
});
