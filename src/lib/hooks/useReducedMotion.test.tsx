import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import { REDUCED_MOTION_QUERY, useReducedMotion } from './useReducedMotion';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('useReducedMotion', () => {
    test('reads the current preference', () => {
        stubMatchMedia({ [ REDUCED_MOTION_QUERY ]: true });

        const { result } = renderHook(() => useReducedMotion());

        expect(result.current).toBe(true);
    });

    test('follows a change of the preference', () => {
        const media = stubMatchMedia({ [ REDUCED_MOTION_QUERY ]: false });
        const { result } = renderHook(() => useReducedMotion());

        act(() => {
            media.set(REDUCED_MOTION_QUERY, true);
        });

        expect(result.current).toBe(true);
    });

    test('unsubscribes on unmount', () => {
        const media = stubMatchMedia();
        const { unmount } = renderHook(() => useReducedMotion());

        expect(media.listenerCount(REDUCED_MOTION_QUERY)).toBe(1);

        unmount();

        expect(media.listenerCount(REDUCED_MOTION_QUERY)).toBe(0);
    });

    // Сервер не знає налаштування: рух дозволено, а CSS `motion-reduce:` ховає
    // зайве з першого кадру (design.md, Risks).
    test('server snapshot is false', () => {
        function Probe() {
            return <span>{ String(useReducedMotion()) }</span>;
        }

        expect(renderToString(<Probe />)).toContain('false');
    });
});
