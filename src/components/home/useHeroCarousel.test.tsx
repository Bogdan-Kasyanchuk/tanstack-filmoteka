import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useHeroCarousel } from './useHeroCarousel';

// Стан поточного постера hero (page-home, D1; spec home-page «Hero carousel
// controls», «Hero autoplay»). 👤 5.2 — хук пише користувач, ці тести — його
// ціль.
//
//   useHeroCarousel({ total, canAutoplay }) → {
//       position, index, next(), previous(), paused, togglePause(), lastChange
//   }

const TOTAL = 20;

function setup(options: { total?: number, canAutoplay?: boolean } = {}) {
    return renderHook(props => useHeroCarousel(props), {
        initialProps: { total: options.total ?? TOTAL, canAutoplay: options.canAutoplay ?? true }
    });
}

function wait(ms: number) {
    act(() => {
        vi.advanceTimersByTime(ms);
    });
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('useHeroCarousel', () => {
    test('starts at the first movie', () => {
        const { result } = setup();

        expect(result.current.position).toBe(0);
        expect(result.current.index).toBe(0);
        expect(result.current.paused).toBe(false);
        expect(result.current.lastChange).toBe('initial');
    });

    // gallery-viewer-and-crew, D1: фото з ряду чи збоку кільця — одразу на кілька місць.
    test('"move" steps by any number of places, as the user', () => {
        const { result } = setup({ canAutoplay: false });

        act(() => {
            result.current.move(3);
        });

        expect(result.current).toMatchObject({ position: 3, index: 3, lastChange: 'user' });

        act(() => {
            result.current.move(-5);
        });

        expect(result.current).toMatchObject({ position: -2, index: TOTAL - 2, lastChange: 'user' });
    });

    // Позиція не загортається (D1): кільце крутиться на −36° · position, і
    // крок з останнього на перший — ті самі 36°, а не 684° назад.
    test('"next" twenty times comes back to the first movie at position 20', () => {
        const { result } = setup({ canAutoplay: false });

        for (let step = 0; step < TOTAL; step++) {
            act(() => {
                result.current.next();
            });
        }

        expect(result.current.index).toBe(0);
        expect(result.current.position).toBe(20);
    });

    test('"previous" from the first movie is the last one at position −1', () => {
        const { result } = setup({ canAutoplay: false });

        act(() => {
            result.current.previous();
        });

        expect(result.current.index).toBe(19);
        expect(result.current.position).toBe(-1);
    });

    test('a manual step is a user change', () => {
        const { result } = setup({ canAutoplay: false });

        act(() => {
            result.current.next();
        });

        expect(result.current.lastChange).toBe('user');

        act(() => {
            result.current.previous();
        });

        expect(result.current.lastChange).toBe('user');
    });

    // «Advances after five seconds».
    test('advances every five seconds on its own', () => {
        const { result } = setup();

        wait(4999);
        expect(result.current.index).toBe(0);

        wait(1);
        expect(result.current.index).toBe(1);
        expect(result.current.lastChange).toBe('auto');

        wait(5000);
        expect(result.current.index).toBe(2);
    });

    // «Manual step restarts the countdown».
    test('a manual step restarts the countdown', () => {
        const { result } = setup();

        wait(4000);
        act(() => {
            result.current.next();
        });

        wait(4000);
        expect(result.current.index).toBe(1);

        wait(1000);
        expect(result.current.index).toBe(2);
    });

    // «Paused by the user»: пауза триває, доки її не зняли.
    test('a pause by the user holds the movie until it is lifted', () => {
        const { result } = setup();

        act(() => {
            result.current.togglePause();
        });

        expect(result.current.paused).toBe(true);

        wait(10_000);
        expect(result.current.index).toBe(0);

        act(() => {
            result.current.togglePause();
        });

        expect(result.current.paused).toBe(false);

        wait(5000);
        expect(result.current.index).toBe(1);
    });

    test('arrows still work while paused', () => {
        const { result } = setup();

        act(() => {
            result.current.togglePause();
            result.current.next();
        });

        expect(result.current.index).toBe(1);
        expect(result.current.paused).toBe(true);
    });

    // Reduced motion, hero поза екраном, прихована вкладка, фокус з клавіатури
    // — усе це `canAutoplay: false` ззовні (D4). Це не пауза користувача.
    test('no autoplay while it is not allowed from outside, and it resumes after', () => {
        const { result, rerender } = setup({ canAutoplay: false });

        wait(10_000);
        expect(result.current.index).toBe(0);
        expect(result.current.paused).toBe(false);

        rerender({ total: TOTAL, canAutoplay: true });

        wait(4999);
        expect(result.current.index).toBe(0);

        wait(1);
        expect(result.current.index).toBe(1);
    });

    test('one movie — nothing to rotate', () => {
        const { result } = setup({ total: 1 });

        wait(10_000);
        expect(result.current.position).toBe(0);
        expect(result.current.index).toBe(0);
    });

    test('no movies — the index is still a number', () => {
        const { result } = setup({ total: 0 });

        wait(10_000);
        expect(result.current.index).toBe(0);
    });

    // Таймер не переживає компонент: інакше крок прийшов би в демонтований hero.
    test('leaves no timer after unmount', () => {
        const { unmount } = setup();

        expect(vi.getTimerCount()).toBe(1);

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });
});
