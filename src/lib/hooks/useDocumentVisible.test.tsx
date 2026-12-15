import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useDocumentVisible } from './useDocumentVisible';

function setVisibility(state: DocumentVisibilityState) {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useDocumentVisible', () => {
    test('visible tab', () => {
        const { result } = renderHook(() => useDocumentVisible());

        expect(result.current).toBe(true);
    });

    test('follows the tab being hidden and shown again', () => {
        const { result } = renderHook(() => useDocumentVisible());

        act(() => {
            setVisibility('hidden');
        });

        expect(result.current).toBe(false);

        act(() => {
            setVisibility('visible');
        });

        expect(result.current).toBe(true);
    });

    test('unsubscribes on unmount', () => {
        const remove = vi.spyOn(document, 'removeEventListener');
        const { unmount } = renderHook(() => useDocumentVisible());

        unmount();

        expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    });

    test('server snapshot is true', () => {
        function Probe() {
            return <span>{ String(useDocumentVisible()) }</span>;
        }

        expect(renderToString(<Probe />)).toContain('true');
    });
});
