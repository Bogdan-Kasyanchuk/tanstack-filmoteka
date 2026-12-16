import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@/lib/hooks/useReducedMotion';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import CardRow from './CardRow';

// spec ui-kit «Card row»; page-home, D7.

type Item = { key: string, title: string };

const items: Item[] = Array.from({ length: 8 }, (_, index) => ({ key: `movie-${ index }`, title: `Movie ${ index }` }));

function Row(props: { items?: Item[], variant?: 'media' | 'people' | 'cast' | 'videos' }) {
    return (
        <CardRow
            title="Trending today"
            items={ props.items ?? items }
            variant={ props.variant ?? 'media' }
            render={ item => <a href={ `/movies/${ item.key }` }>{ item.title }</a> }
        />
    );
}

const scrollBy = vi.fn();

beforeEach(() => {
    stubMatchMedia();
    scrollBy.mockClear();
    // jsdom не прокручує й не рахує розкладку: картки 237 з проміжком 24, як
    // ряд медіа на 1440.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const index = this.parentElement ? [ ...this.parentElement.children ].indexOf(this) : 0;

        return { left: index * 261, width: 237 } as DOMRect;
    });
    Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: scrollBy });
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function rowParts() {
    const list = screen.getByRole('list', { name: 'Trending today' });
    const cards = within(list).getAllByRole('listitem');

    return { list, cards };
}

describe('CardRow', () => {
    test('is a section named by its heading, with a list item per record', () => {
        stubIntersectionObserver();
        render(<Row />);

        const section = screen.getByRole('region', { name: 'Trending today' });

        expect(within(section).getByRole('heading', { level: 2, name: 'Trending today' })).toBeInTheDocument();
        expect(rowParts().cards).toHaveLength(8);
        expect(within(section).getByRole('link', { name: 'Movie 0' })).toHaveAttribute('href', '/movies/movie-0');
    });

    test('at the start "Previous" is disabled and "Next" is not', () => {
        stubIntersectionObserver();
        render(<Row />);

        expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    });

    test('arrow state follows the first and the last card', () => {
        const observers = stubIntersectionObserver();

        render(<Row />);

        const { list, cards } = rowParts();
        const observer = observers.at(-1);

        expect(observer?.options?.root).toBe(list);
        expect(observer?.targets).toEqual(new Set([ cards[ 0 ], cards.at(-1) ]));

        act(() => {
            observer?.report(cards[ 0 ]!, false);
            observer?.report(cards.at(-1)!, true);
        });

        expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    });

    test('a row that fits whole has both arrows disabled', () => {
        const observers = stubIntersectionObserver();

        render(<Row items={ items.slice(0, 3) } />);

        const { cards } = rowParts();

        act(() => {
            observers.at(-1)?.report(cards[ 0 ]!, true);
            observers.at(-1)?.report(cards.at(-1)!, true);
        });

        expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    });

    test('"Next" scrolls one card forward, "Previous" — back, smoothly', () => {
        const observers = stubIntersectionObserver();

        render(<Row />);

        const { cards } = rowParts();

        fireEvent.click(screen.getByRole('button', { name: 'Next' }));

        expect(scrollBy).toHaveBeenLastCalledWith({ left: 261, behavior: 'smooth' });

        act(() => {
            observers.at(-1)?.report(cards[ 0 ]!, false);
        });

        fireEvent.click(screen.getByRole('button', { name: 'Previous' }));

        expect(scrollBy).toHaveBeenLastCalledWith({ left: -261, behavior: 'smooth' });
    });

    // Явний `behavior` у `scrollBy` перекриває CSS `scroll-behavior`, тож
    // reduced motion треба врахувати в JS.
    test('under reduced motion the row jumps instead of scrolling smoothly', () => {
        stubMatchMedia({ [ REDUCED_MOTION_QUERY ]: true });
        stubIntersectionObserver();

        render(<Row />);

        fireEvent.click(screen.getByRole('button', { name: 'Next' }));

        expect(scrollBy).toHaveBeenLastCalledWith({ left: 261, behavior: 'auto' });
    });

    test('disconnects the observer on unmount', () => {
        const observers = stubIntersectionObserver();
        const { unmount } = render(<Row />);

        unmount();

        expect(observers.every(observer => observer.disconnected)).toBe(true);
    });

    // Без JS стрілки нічого б не робили (D6): у серверному HTML їх немає,
    // а картки й посилання є.
    test('server render has the cards but no arrows', () => {
        const html = renderToString(<Row />);

        expect(html).toContain('Movie 7');
        expect(html).not.toContain('aria-label="Next"');
        expect(html).not.toContain('aria-label="Previous"');
    });

    // Скільки записів видно від md і ширина на mobile (spec ui-kit «Card row»,
    // таблиця варіантів; page-movie-tv-details, D13).
    test.each([
        [ 'media', 'md:gap-6', [ 'basis-32', 'md:card-row-5' ] ],
        [ 'people', 'md:gap-4', [ 'basis-32', 'md:card-row-6' ] ],
        [ 'cast', 'md:gap-4', [ 'basis-32', 'md:card-row-8' ] ],
        [ 'videos', 'md:gap-6', [ 'basis-67.5', 'md:card-row-4' ] ]
    ] as const)('variant %s: list %s, items %j', (variant, gap, widths) => {
        stubIntersectionObserver();
        render(<Row variant={ variant } />);

        const { list, cards } = rowParts();

        expect(list).toHaveClass(gap);
        expect(cards[ 0 ]).toHaveClass(...widths);
    });

    test('the videos item drops the 128 px mobile width', () => {
        stubIntersectionObserver();
        render(<Row variant="videos" />);

        expect(rowParts().cards[ 0 ]).not.toHaveClass('basis-32');
    });
});
