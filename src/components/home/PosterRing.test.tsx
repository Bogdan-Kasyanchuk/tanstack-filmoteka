import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadHomeHero } from '@/tmdb/lists.server';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import PosterRing from './PosterRing';
import { RING_DESKTOP, RING_MOBILE, ringStepWidth } from './ringGeometry';

// Фільми hero — з фікстури через той самий `loadHomeHero`, що й на сервері (MSW).
vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let items: HeroItem[];

beforeAll(async () => {
    items = await loadHomeHero({ locale: 'en' });
});

const onMove = vi.fn();
const onOpen = vi.fn();
const onDragChange = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    stubMatchMedia({ '(min-width: 768px)': true });
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: vi.fn() });
});

afterEach(() => {
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture;
});

function renderRing(position: number) {
    return render(<PosterRing
        items={ items }
        position={ position }
        onMove={ onMove }
        onOpen={ onOpen }
        onDragChange={ onDragChange }
    />);
}

function frontPoster(container: HTMLElement) {
    return container.querySelector('[data-front="true"] img');
}

describe('PosterRing', () => {
    // spec home-page «Ring is hidden from assistive technologies».
    test('is hidden from assistive technologies', () => {
        const { container } = renderRing(0);

        const ring = container.firstElementChild;

        expect(ring).toHaveAttribute('aria-hidden', 'true');
        expect(screen.queryAllByRole('img')).toHaveLength(0);
    });

    test('ten posters, the current movie in front', () => {
        const { container } = renderRing(3);

        expect(container.querySelectorAll('img')).toHaveLength(10);
        expect(container.querySelectorAll('[data-front="true"]')).toHaveLength(1);
        expect(frontPoster(container)?.getAttribute('src')).toContain(items[ 3 ]!.posterPath!);
    });

    test('a position before the first movie puts the last one in front', () => {
        const { container } = renderRing(-1);

        expect(frontPoster(container)?.getAttribute('src')).toContain(items.at(-1)!.posterPath!);
    });

    // Кільце повертається на −36° за крок; позиція не загортається (D1).
    test('the ring turns by 36° per step', () => {
        const { container } = renderRing(21);

        expect(container.querySelector('[data-ring]')).toHaveStyle({ transform: 'rotateY(-756deg)' });
    });

    // Лише фільм №1, що спереду при SSR, — LCP-кандидат (D3).
    test('only the first front poster is a priority image, the rest are lazy and low', () => {
        const { container } = renderRing(0);

        const front = frontPoster(container);
        const rest = [ ...container.querySelectorAll('[data-front="false"] img') ];

        expect(front).toHaveAttribute('fetchpriority', 'high');
        expect(rest).toHaveLength(9);
        rest.forEach(img => {
            expect(img).toHaveAttribute('loading', 'lazy');
            expect(img).toHaveAttribute('fetchpriority', 'low');
        });
    });
});

// spec home-page «Hero ring gestures» (3d-home-poster-ring, D7, D10).
describe('gestures', () => {
    const slot = (container: HTMLElement, index: number) => container.querySelectorAll('[data-front]')[ index ]!;
    const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };

    function drag(poster: Element, dx: number) {
        fireEvent.pointerDown(poster, { ...pointer, clientX: 500 });
        fireEvent.pointerMove(poster, { ...pointer, clientX: 500 + dx });
    }

    test.each([
        [ 'on the right — the next movie', 1, 0, 1 ],
        [ 'on the left — the previous one', 9, 0, -1 ],
        [ 'three steps away — three movies at once', 3, 0, 3 ],
        [ 'on the right of the last movie', 0, 19, 1 ]
    ])('a click on the poster %s', (_, index, position, delta) => {
        const { container } = renderRing(position);

        fireEvent.click(slot(container, index));

        expect(onMove).toHaveBeenCalledExactlyOnceWith(delta);
        expect(onOpen).not.toHaveBeenCalled();
    });

    test('a click on the front poster opens the movie', () => {
        const { container } = renderRing(13);

        fireEvent.click(slot(container, 3));

        expect(onOpen).toHaveBeenCalledOnce();
        expect(onMove).not.toHaveBeenCalled();
    });

    test('while dragged, the ring is under the finger, without a transition', () => {
        const { container } = renderRing(0);
        const ring = container.querySelector('[data-ring]')!;

        expect(ring).not.toHaveClass('transition-none');

        drag(slot(container, 0), -0.25 * ringStepWidth(RING_DESKTOP, 10));

        expect(ring.getAttribute('style')).toMatch(/rotateY\(-9(\.0+\d*)?deg\)/);
        expect(ring).toHaveClass('transition-none');
        expect(onDragChange).toHaveBeenLastCalledWith(true);

        fireEvent.pointerUp(slot(container, 0), { ...pointer, buttons: 0 });

        expect(ring).toHaveStyle({ transform: 'rotateY(0deg)' });
        expect(ring).not.toHaveClass('transition-none');
        expect(onDragChange).toHaveBeenLastCalledWith(false);
    });

    test.each([
        [ 'desktop', true, RING_DESKTOP ],
        [ 'mobile', false, RING_MOBILE ]
    ])('%s: dragged left by a poster — the next movie; the click after it is swallowed', (_, wide, size) => {
        stubMatchMedia({ '(min-width: 768px)': wide });

        const { container } = renderRing(0);

        drag(slot(container, 0), -ringStepWidth(size, 10));

        expect(onMove).toHaveBeenCalledExactlyOnceWith(1);

        fireEvent.pointerUp(slot(container, 0), { ...pointer, buttons: 0 });
        fireEvent.click(slot(container, 0), { detail: 1 });

        expect(onOpen).not.toHaveBeenCalled();
    });

    test('vertical scrolling stays with the browser', () => {
        const { container } = renderRing(0);

        expect(container.firstElementChild).toHaveClass('touch-pan-y');
    });
});
