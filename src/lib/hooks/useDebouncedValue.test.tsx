import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useDebouncedValue } from './useDebouncedValue';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

function advance(ms: number) {
    act(() => {
        vi.advanceTimersByTime(ms);
    });
}

describe('useDebouncedValue', () => {
    test('only the value that stayed for the delay gets through', () => {
        const seen: string[] = [];
        const { result, rerender } = renderHook(({ value }) => {
            const settled = useDebouncedValue(value, 300);

            seen.push(settled);

            return settled;
        }, { initialProps: { value: '' } });

        rerender({ value: 't' });
        advance(200);
        rerender({ value: 'the' });
        advance(299);

        expect(result.current).toBe('');

        advance(1);

        expect(result.current).toBe('the');
        expect(seen).not.toContain('t');
    });

    test('unmounting cancels the timer', () => {
        const { rerender, unmount } = renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: '' } });

        rerender({ value: 'the' });
        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });
});
