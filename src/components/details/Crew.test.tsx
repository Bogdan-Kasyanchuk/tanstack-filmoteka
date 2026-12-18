import { RouterProvider } from '@tanstack/react-router';
import { fireEvent, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import type { CrewDepartment as Department } from '@/tmdb/schemas/details';

import { renderAtUrl } from '../../../tests/unit/router';

import Crew from './Crew';

// spec media-details-page «Cast and crew»; gallery-viewer-and-crew, D6. Згорнута
// секція тримає в DOM щонайбільше чотири відділи по три людини — найширший
// згорнутий вигляд (xl). Що з них видно на вужчих екранах (mobile — троє підряд
// з відділів, `data-fold-mobile`), вирішує утиліта `crew-folded`: jsdom стилів
// не рахує, тож видимість перевіряє e2e.

const FOLDED = 'crew-folded';

let nextId = 1;

function department(name: string, size: number): Department {
    return {
        department: name,
        people: Array.from({ length: size }, () => {
            const id = nextId++;

            return { key: `person-${ id }`, id, name: `Person ${ id }`, profilePath: null, jobs: [ 'Job' ] };
        })
    };
}

function grid() {
    return screen.getByRole('region', { name: 'Crew' }).querySelector('.grid')!;
}

describe('Crew', () => {
    const five = () => [ 'Directing', 'Writing', 'Production', 'Sound', 'Art' ].map(name => department(name, 5));
    const people = () => screen.queryAllByRole('listitem').length;
    const headings = () => screen.getAllByRole('heading', { level: 3 }).length;

    test('folded: four departments by three people in the DOM, one "Show more"', async () => {
        await renderAtUrl(<Crew crew={ five() } />, '/movies/550');

        expect(people()).toBe(12);
        expect(headings()).toBe(4);
        expect(screen.getAllByRole('button')).toHaveLength(1);

        const button = screen.getByRole('button', { name: 'Show more' });

        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveAttribute('aria-controls', grid().id);
        expect(grid()).toHaveAttribute('data-collapsible');
        expect(grid()).toHaveClass(FOLDED);
    });

    test('"Show more" adds the rest, "Show less" removes it and keeps the focus', async () => {
        await renderAtUrl(<Crew crew={ five() } />, '/movies/550');

        const button = screen.getByRole('button', { name: 'Show more' });
        const first = screen.getAllByRole('listitem')[ 0 ];

        button.focus();
        fireEvent.click(button);

        expect(people()).toBe(25);
        expect(headings()).toBe(5);
        expect(screen.getAllByRole('listitem')[ 0 ]).toBe(first);

        fireEvent.click(button);

        expect(people()).toBe(12);
        expect(headings()).toBe(4);
        expect(button).toHaveFocus();
    });

    // Без JS: решта — у `<noscript>`, і ніхто не повторюється.
    test('the server sends the rest in <noscript>, each person once', async () => {
        const { router } = await renderAtUrl(<Crew crew={ five() } />, '/movies/550');
        const html = renderToString(<RouterProvider router={ router } />);
        const outside = html.replaceAll(/<noscript>.*?<\/noscript>/gs, '');
        const links = (part: string) => [ ...part.matchAll(/href="(\/people\/\d+)"/g) ].map(match => match[ 1 ]);

        expect(links(outside)).toHaveLength(12);
        expect(links(html)).toHaveLength(25);
        expect(new Set(links(html)).size).toBe(25);
        expect(html).not.toContain('<button');
    });

    test('nothing to add — no <noscript>', async () => {
        const { router } = await renderAtUrl(<Crew crew={ [ department('Directing', 3), department('Writing', 1) ] } />, '/movies/550');

        expect(renderToString(<RouterProvider router={ router } />)).not.toContain('<noscript>');
    });

    test('"Show more" opens every department, "Show less" folds them again', async () => {
        await renderAtUrl(<Crew crew={ [ department('Directing', 2), department('Production', 5) ] } />, '/movies/550');

        const button = screen.getByRole('button', { name: 'Show more' });

        fireEvent.click(button);

        expect(button).toHaveAccessibleName('Show less');
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(grid()).not.toHaveClass(FOLDED);

        fireEvent.click(button);

        expect(button).toHaveAccessibleName('Show more');
        expect(grid()).toHaveClass(FOLDED);
    });

    test('one short department: no button, nothing hidden', async () => {
        await renderAtUrl(<Crew crew={ [ department('Directing', 3) ] } />, '/movies/550');

        expect(screen.queryByRole('button')).toBeNull();
        expect(grid()).not.toHaveAttribute('data-collapsible');
        expect(grid()).not.toHaveClass(FOLDED);
    });

    test('short departments that fit the first row: the button only where the row is narrower', async () => {
        await renderAtUrl(<Crew crew={ [ department('Directing', 3), department('Writing', 1), department('Sound', 2) ] } />, '/movies/550');

        // Три відділи: на mobile і md другий ряд є, від lg (3 колонки) — ні.
        const wrapper = screen.getByRole('button', { name: 'Show more' }).parentElement!;

        expect(grid()).toHaveClass(FOLDED);
        expect(wrapper).toHaveClass('lg:hidden');
        expect(wrapper).not.toHaveClass('md:hidden');
    });

    test('mobile: three people in a row, borrowed from the next departments', async () => {
        await renderAtUrl(<Crew crew={ [ department('Directing', 1), department('Writing', 3), department('Sound', 2) ] } />, '/movies/550');

        const departments = [ ...grid().children ];
        const folded = (element: Element) => element.hasAttribute('data-fold-mobile');

        // Directing — 1, Writing — ще двоє; третій з Writing і весь Sound — сховані.
        expect(departments.map(folded)).toEqual([ false, false, true ]);
        expect(screen.getAllByRole('listitem').map(folded)).toEqual([ false, false, false, true, true, true ]);
    });

    test('three people in all: nothing folds on mobile, the button is only from md', async () => {
        await renderAtUrl(<Crew crew={ [ department('Directing', 1), department('Writing', 1), department('Sound', 1) ] } />, '/movies/550');

        const wrapper = screen.getByRole('button', { name: 'Show more' }).parentElement!;

        expect(grid().querySelector('[data-fold-mobile]')).toBeNull();
        expect(wrapper).toHaveClass('max-md:hidden');
        expect(wrapper).toHaveClass('lg:hidden');
        expect(wrapper).not.toHaveClass('md:hidden');
    });

    test('the button speaks the language of the page', async () => {
        await renderAtUrl(<Crew crew={ [ department('Production', 4) ] } />, '/uk/movies/550');

        expect(screen.getByRole('button', { name: 'Показати більше' })).toBeInTheDocument();
    });
});
