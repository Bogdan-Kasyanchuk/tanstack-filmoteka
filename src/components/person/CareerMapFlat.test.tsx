import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';

import CareerMapFlat from './CareerMapFlat';
import { type CareerMap, careerMap, floorLines, project } from './careerMapLayout';
import { filmographyGroups } from './filmographyGroups';

// spec person-page «Career map»; 3d-person-constellation, D3, D8.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let map: CareerMap;

beforeAll(async () => {
    map = careerMap(filmographyGroups(await loadPerson({ id: 17288, locale: 'en' }))[ 0 ]!.credits)!;
});

function stars(root: ParentNode) {
    return [ ...root.querySelectorAll('[data-stars] circle') ];
}

describe('CareerMapFlat', () => {
    test('every star is where the scene shows it', () => {
        const { container } = render(<CareerMapFlat map={ map } />);

        expect(stars(container)).toHaveLength(75);

        stars(container).forEach((circle, index) => {
            const { x, y, scale } = project(map.stars[ index ]!);

            expect(circle.getAttribute('cx')).toBe(`${ (x * 100).toFixed(1) }%`);
            expect(circle.getAttribute('cy')).toBe(`${ (y * 100).toFixed(1) }%`);
            expect(Number(circle.getAttribute('r'))).toBeCloseTo(map.stars[ index ]!.radius * scale, 1);
        });
    });

    test('labels and years; some labels are only for wide screens', () => {
        render(<CareerMapFlat map={ map } />);

        const labels = map.labels.map(({ credit }) => screen.getByText(credit.card.title));

        expect(labels.length).toBeGreaterThan(map.narrowLabels);
        expect(labels.map(label => label.classList.contains('hidden'))).toEqual(labels.map((_, index) => index >= map.narrowLabels));

        for (const { year } of map.years) {
            expect(screen.getByText(year)).toBeInTheDocument();
        }
    });

    test('the floor and the line between the labelled stars', () => {
        const { container } = render(<CareerMapFlat map={ map } />);

        expect(container.querySelectorAll('[data-floor] line')).toHaveLength(floorLines().length);
        expect(container.querySelectorAll('[data-line] line')).toHaveLength(map.line.length - 1);
    });

    test('the server sends the whole map', () => {
        const template = document.createElement('template');

        template.innerHTML = renderToString(<CareerMapFlat map={ map } />);

        expect(stars(template.content)).toHaveLength(75);
        expect(template.content.textContent).toContain('Inglourious Basterds');
    });
});
