import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import { useMediaQuery } from './useMediaQuery';

const WIDE = '(min-width: 768px)';
const TALL = '(min-height: 900px)';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
    test('reads the current match', () => {
        stubMatchMedia({ [ WIDE ]: true });

        const { result } = renderHook(() => useMediaQuery(WIDE));

        expect(result.current).toBe(true);
    });

    test('follows a change', () => {
        const media = stubMatchMedia({ [ WIDE ]: false });
        const { result } = renderHook(() => useMediaQuery(WIDE));

        act(() => {
            media.set(WIDE, true);
        });

        expect(result.current).toBe(true);
    });

    test('a new query: the old subscription is dropped', () => {
        const media = stubMatchMedia({ [ TALL ]: true });
        const { result, rerender } = renderHook((query: string) => useMediaQuery(query), { initialProps: WIDE });

        expect(result.current).toBe(false);

        rerender(TALL);

        expect(result.current).toBe(true);
        expect(media.listenerCount(WIDE)).toBe(0);
        expect(media.listenerCount(TALL)).toBe(1);
    });

    test('unsubscribes on unmount', () => {
        const media = stubMatchMedia();
        const { unmount } = renderHook(() => useMediaQuery(WIDE));

        unmount();

        expect(media.listenerCount(WIDE)).toBe(0);
    });

    // Сервер вікна не бачить.
    test('server snapshot is false', () => {
        function Probe() {
            return <span>{ String(useMediaQuery(WIDE)) }</span>;
        }

        expect(renderToString(<Probe />)).toContain('false');
    });
});
