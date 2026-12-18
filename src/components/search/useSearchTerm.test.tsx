import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useSearchTerm } from './useSearchTerm';

// Текст поля і адреса (зміна search, D4; spec «Search as you type», «Field
// follows the address»). `commit` — навігація: адресу (`query`) тест змінює сам,
// тож видно і набір, що випереджає відповідь.

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

function renderTerm(query = '') {
    const commit = vi.fn<(query: string) => void>();
    const { result, rerender } = renderHook(props => useSearchTerm({ query: props.query, commit }), { initialProps: { query } });

    return {
        commit,
        term: () => result.current.term,
        type: (text: string) => {
            act(() => {
                result.current.setTerm(text);
            });
        },
        flush: () => {
            act(() => {
                result.current.flush();
            });
        },
        clear: () => {
            act(() => {
                result.current.clear();
            });
        },
        pause: (ms = 300) => {
            act(() => {
                vi.advanceTimersByTime(ms);
            });
        },
        address: (next: string) => {
            rerender({ query: next });
        }
    };
}

describe('typing', () => {
    test('one commit after the pause, with the last text', () => {
        const field = renderTerm();

        field.type('t');
        field.pause(200);
        field.type('the');
        field.pause(299);
        expect(field.commit).not.toHaveBeenCalled();

        field.pause(1);
        expect(field.commit).toHaveBeenCalledExactlyOnceWith('the');
    });

    test('flush commits at once, and the pause does not repeat it', () => {
        const field = renderTerm();

        field.type(' the ');
        field.flush();
        expect(field.commit).toHaveBeenCalledExactlyOnceWith('the');
        expect(field.term()).toBe(' the ');

        field.pause();
        field.flush();
        expect(field.commit).toHaveBeenCalledTimes(1);
    });

    test.each([ 'the ', 'th', ' t ' ])('%j after «the» starts no search', text => {
        const field = renderTerm('the');

        field.type(text);
        field.pause();
        field.flush();

        expect(field.commit).not.toHaveBeenCalled();
        expect(field.term()).toBe(text);
    });

    test.each([ '', '   ' ])('%j after «the» removes the query', text => {
        const field = renderTerm('the');

        field.type(text);
        field.pause();

        expect(field.commit).toHaveBeenCalledExactlyOnceWith('');
    });

    test('unmounting cancels the pause', () => {
        const commit = vi.fn();
        const { result, unmount } = renderHook(() => useSearchTerm({ query: '', commit }));

        act(() => {
            result.current.setTerm('the');
        });
        unmount();
        vi.advanceTimersByTime(300);

        expect(commit).not.toHaveBeenCalled();
    });
});

describe('the address catches up', () => {
    test('with our own commit — the text typed since stays', () => {
        const field = renderTerm();

        field.type('the');
        field.pause();
        field.type('the wi');
        field.address('the');

        expect(field.term()).toBe('the wi');

        field.pause();
        expect(field.commit).toHaveBeenLastCalledWith('the wi');
    });

    // Роутер застосував «the», коли поле вже відправило «the wire».
    test('with an older commit while a newer one is on its way', () => {
        const field = renderTerm();

        field.type('the');
        field.pause();
        field.type('the wire');
        field.pause();
        field.type('the wire ');
        field.address('the');
        expect(field.term()).toBe('the wire ');

        field.address('the wire');
        field.pause();

        expect(field.term()).toBe('the wire ');
        expect(field.commit.mock.calls).toEqual([ [ 'the' ], [ 'the wire' ] ]);
    });

    // Проміжний запит роутер міг скасувати: адресою він не стане, і пізніша
    // чужа навігація на нього — уже не наша.
    test('a skipped commit is not mistaken for our own later', () => {
        const field = renderTerm('the');

        field.type('wire');
        field.pause();
        field.type('the');
        field.pause();
        expect(field.commit.mock.calls).toEqual([ [ 'wire' ], [ 'the' ] ]);

        field.address('wire');
        expect(field.term()).toBe('wire');
    });
});

describe('someone else changed the address', () => {
    test('Back and Forward: the text follows, the pending pause is cancelled', () => {
        const field = renderTerm('wire');

        field.type('wire in');
        field.address('the');
        expect(field.term()).toBe('the');

        field.pause();
        expect(field.commit).not.toHaveBeenCalled();

        field.address('wire');
        expect(field.term()).toBe('wire');
    });

    test('Back to a query we committed before', () => {
        const field = renderTerm('the');

        field.type('wire');
        field.pause();
        field.address('wire');
        field.address('the');
        expect(field.term()).toBe('the');

        field.address('wire');
        expect(field.term()).toBe('wire');
    });
});

describe('clear', () => {
    test('one commit of the empty query', () => {
        const field = renderTerm('the');

        field.clear();
        expect(field.term()).toBe('');
        expect(field.commit).toHaveBeenCalledExactlyOnceWith('');

        field.pause();
        field.address('');
        expect(field.commit).toHaveBeenCalledTimes(1);
    });

    test('a text that never became a query — nothing to remove', () => {
        const field = renderTerm();

        field.type('the');
        field.clear();
        field.pause();

        expect(field.term()).toBe('');
        expect(field.commit).not.toHaveBeenCalled();
    });
});
