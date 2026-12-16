import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import SectionTabs from './SectionTabs';

// spec ui-kit «Section tabs»; page-movie-tv-details, D5.

const SECTIONS = [
    { id: 'cast', label: 'Cast', count: 75 },
    { id: 'crew', label: 'Crew', count: 187 },
    { id: 'recommendations', label: 'Recommendations', count: null }
];

function Page() {
    return (
        <>
            <SectionTabs sections={ SECTIONS } />
            { SECTIONS.map(section => (
                <section
                    key={ section.id }
                    id={ section.id }
                >
                    <h2>{ section.label }</h2>
                </section>
            )) }
        </>
    );
}

beforeEach(() => {
    stubMatchMedia();
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
});

function tabs() {
    return within(screen.getByRole('navigation', { name: 'Sections' }));
}

describe('SectionTabs', () => {
    test('a navigation named "Sections" with an anchor per section and grey counters', async () => {
        stubIntersectionObserver();
        await renderAtUrl(<Page />, '/movies/550');

        const links = tabs().getAllByRole('link');

        expect(links.map(link => link.getAttribute('href'))).toEqual([ '#cast', '#crew', '#recommendations' ]);
        expect(links[ 0 ]).toHaveTextContent('Cast 75');
        expect(within(links[ 0 ]!).getByText('75')).toHaveClass('text-dim');
        expect(links[ 2 ]).toHaveTextContent(/^Recommendations$/);
    });

    test('no current item until a section reaches the band', async () => {
        stubIntersectionObserver();
        await renderAtUrl(<Page />, '/movies/550');

        expect(tabs().getAllByRole('link').filter(link => link.hasAttribute('aria-current'))).toEqual([]);
    });

    test('the current item follows the section in the band', async () => {
        const observers = stubIntersectionObserver();

        await renderAtUrl(<Page />, '/movies/550');

        const observer = observers.at(-1)!;
        const section = (id: string) => document.getElementById(id)!;

        expect(observer.options?.rootMargin).toBe('-120px 0px -60% 0px');
        expect([ ...observer.targets ]).toEqual([ section('cast'), section('crew'), section('recommendations') ]);

        act(() => {
            observer.report(section('cast'), true);
        });
        expect(tabs().getByRole('link', { name: 'Cast 75' })).toHaveAttribute('aria-current', 'true');

        act(() => {
            observer.report(section('crew'), true);
            observer.report(section('cast'), false);
        });
        expect(tabs().getByRole('link', { name: 'Crew 187' })).toHaveAttribute('aria-current', 'true');
        expect(tabs().getByRole('link', { name: 'Cast 75' })).not.toHaveAttribute('aria-current');
    });

    test('a short section at the top stays current while the next one also enters the band', async () => {
        const observers = stubIntersectionObserver();

        await renderAtUrl(<Page />, '/movies/550');

        const observer = observers.at(-1)!;
        const section = (id: string) => document.getElementById(id)!;

        // Перейшли на низьку секцію (Production companies на сторінці): вона
        // вгорі смуги, а під нею в смугу вже зайшла наступна.
        act(() => {
            observer.report(section('crew'), true);
            observer.report(section('recommendations'), true);
        });
        expect(tabs().getByRole('link', { name: 'Crew 187' })).toHaveAttribute('aria-current', 'true');
        expect(tabs().getByRole('link', { name: 'Recommendations' })).not.toHaveAttribute('aria-current');

        act(() => {
            observer.report(section('crew'), false);
        });
        expect(tabs().getByRole('link', { name: 'Recommendations' })).toHaveAttribute('aria-current', 'true');
    });

    test('a click moves the address to the section hash without a page load', async () => {
        stubIntersectionObserver();
        // jsdom не має `scrollIntoView`: його кличе роутер для `hashScrollIntoView`.
        Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
        await renderAtUrl(<Page />, '/movies/550');

        const link = tabs().getByRole('link', { name: 'Crew 187' });
        const notPrevented = fireEvent.click(link);

        expect(notPrevented).toBe(false);
        await vi.waitFor(() => {
            expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
        });
    });

    test('sticky under the header from md, a scrolling row on mobile', async () => {
        stubIntersectionObserver();
        await renderAtUrl(<Page />, '/movies/550');

        expect(screen.getByRole('navigation', { name: 'Sections' })).toHaveClass('md:sticky', 'md:top-15');
        expect(screen.getByRole('list')).toHaveClass('overflow-x-auto', 'edge-fade');
    });
});
