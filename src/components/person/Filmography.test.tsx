import { RouterProvider } from '@tanstack/react-router';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import Filmography from './Filmography';

// spec «Filmography by department», «Long departments are folded»;
// page-person, D4.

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

function list(name: RegExp) {
    return screen.getByRole('list', { name });
}

function rows(name: RegExp) {
    return within(list(name)).getAllByRole('listitem');
}

function button(name: RegExp) {
    return document.querySelector<HTMLButtonElement>(`[aria-controls="${ list(name).id }"]`)!;
}

describe('Filmography', () => {
    test('departments with their counts under the title', async () => {
        await renderAtUrl(<Filmography person={ person } />, '/people/17288');

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Filmography');
        expect(screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([ 'Acting 86', 'Production 15' ]);
    });

    test('department names in Ukrainian', async () => {
        await renderAtUrl(<Filmography person={ person } />, '/uk/people/17288');

        expect(screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([ 'Акторська гра 86', 'Продюсування 15' ]);
    });

    test('"Show more" opens the whole department and folds it back; the other one does not change', async () => {
        await renderAtUrl(<Filmography person={ person } />, '/people/17288');

        expect(rows(/Acting/)).toHaveLength(12);
        expect(rows(/Production/)).toHaveLength(12);
        expect(button(/Acting/)).toHaveTextContent('Show more');
        expect(button(/Acting/)).toHaveAttribute('aria-expanded', 'false');

        const toggle = button(/Acting/);

        toggle.focus();
        fireEvent.click(toggle);

        expect(rows(/Acting/)).toHaveLength(86);
        expect(rows(/Production/)).toHaveLength(12);
        expect(button(/Acting/)).toHaveTextContent('Show less');
        expect(button(/Acting/)).toHaveAttribute('aria-expanded', 'true');
        // Та сама кнопка, а не нова на її місці: фокус лишається.
        expect(toggle).toHaveFocus();
        expect(button(/Acting/)).toBe(toggle);

        fireEvent.click(button(/Acting/));

        expect(rows(/Acting/)).toHaveLength(12);
        expect(button(/Acting/)).toHaveFocus();
    });

    test('the career map is between the title and the lists', async () => {
        await renderAtUrl(<Filmography person={ person } />, '/people/17288');

        const map = screen.getByRole('img', { name: /^Career map: Acting, 75 titles/ });

        expect(screen.getByRole('heading', { level: 2 }).compareDocumentPosition(map)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(map.compareDocumentPosition(list(/Acting/))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    test('a department of 12 has no button', async () => {
        await renderAtUrl(
            <Filmography person={ { ...person, filmography: { cast: person.filmography.cast.slice(0, 12), crew: [] } } } />,
            '/people/17288'
        );

        expect(rows(/Acting/)).toHaveLength(12);
        expect(screen.queryByRole('button')).toBeNull();
    });

    // Без JS: решта рядків є в HTML сервера, але в `<noscript>`.
    test('the server sends the rest of the rows in <noscript> and no buttons', async () => {
        const { router } = await renderAtUrl(<Filmography person={ person } />, '/people/17288');
        const html = renderToString(<RouterProvider router={ router } />);
        const noscripts = [ ...html.matchAll(/<noscript>(.*?)<\/noscript>/gs) ].map(match => match[ 1 ]!);
        const outside = html.replace(/<noscript>.*?<\/noscript>/gs, '');

        expect(noscripts.map(part => part.match(/<li[ >]/g)?.length)).toEqual([ 86 - 12, 15 - 12 ]);
        expect(outside.match(/<li[ >]/g)).toHaveLength(24);
        // Кнопки є лише в перемикача карти кар'єри, його без JS ховає `NO_SCRIPT_CSS`.
        expect(html.match(/<button/g)).toHaveLength(2);
        expect(html).not.toContain('aria-expanded');
    });

    test('no credits — no section', async () => {
        const { container } = await renderAtUrl(
            <Filmography person={ { ...person, filmography: { cast: [], crew: [] } } } />,
            '/people/17288'
        );

        expect(container).toBeEmptyDOMElement();
    });
});
