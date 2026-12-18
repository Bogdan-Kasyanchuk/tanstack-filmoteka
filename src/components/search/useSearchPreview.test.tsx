import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { SearchPreviewInput } from '@/tmdb/search';

import { useSearchPreview } from './useSearchPreview';

// Прев'ю попапа (зміна search, D10; spec «Search preview in the popup»).
// Server fn у jsdom не працює — `queryFn` підмінено, відповіді віддає тест.

type Request = {
    input: SearchPreviewInput,
    resolve: (data: string) => void,
    reject: () => void
};

const requests = vi.hoisted(() => [] as Request[]);

vi.mock('@/tmdb/search', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/search')>();

    return {
        ...actual,
        searchPreviewQueryOptions: (input: SearchPreviewInput) => ({
            ...actual.searchPreviewQueryOptions(input),
            queryFn: () => new Promise((resolve, reject) => {
                requests.push({
                    input,
                    resolve,
                    reject: () => {
                        reject(new Error('TMDB is down'));
                    }
                });
            })
        })
    };
});

beforeEach(() => {
    vi.useFakeTimers();
    requests.length = 0;
    window.history.replaceState(null, '', '/');
});

afterEach(() => {
    vi.useRealTimers();
});

function renderPreview() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = (props: { children: ReactNode }) => <QueryClientProvider client={ client }>{ props.children }</QueryClientProvider>;
    const { result, rerender } = renderHook(props => useSearchPreview(props.term), { initialProps: { term: '' }, wrapper });

    return {
        current: () => result.current,
        type: (term: string) => {
            rerender({ term });
        },
        wait: (ms = 300) => act(() => vi.advanceTimersByTimeAsync(ms)),
        answer: (index: number, data: string) => act(async () => {
            requests[ index ]!.resolve(data);
            await vi.advanceTimersByTimeAsync(0);
        }),
        fail: (index: number) => act(async () => {
            requests[ index ]!.reject();
            await vi.advanceTimersByTimeAsync(0);
        })
    };
}

function queries() {
    return requests.map(request => request.input.query);
}

describe('useSearchPreview', () => {
    test.each([ 'th', '   ' ])('%j asks for nothing', async term => {
        const preview = renderPreview();

        preview.type(term);
        await preview.wait();

        expect(requests).toHaveLength(0);
        expect(preview.current()).toMatchObject({ query: null, data: undefined });
    });

    test('one request after the pause, without adult titles, in the language of the page', async () => {
        window.history.replaceState(null, '', '/uk');

        const preview = renderPreview();

        for (const term of [ 't', 'th', 'the' ]) {
            preview.type(term);
            await preview.wait(100);
        }

        expect(requests).toHaveLength(0);

        await preview.wait(200);
        expect(requests.map(request => request.input)).toEqual([ { query: 'the', adult: false, locale: 'uk' } ]);
        expect(preview.current()).toMatchObject({ query: 'the', data: undefined, updating: false });

        await preview.answer(0, 'THE');
        expect(preview.current()).toMatchObject({ query: 'the', data: 'THE', updating: false });
    });

    test('the previous preview stays, with its own query, until the new one comes', async () => {
        const preview = renderPreview();

        preview.type('the');
        await preview.wait();
        await preview.answer(0, 'THE');

        preview.type('wire');
        await preview.wait();
        expect(queries()).toEqual([ 'the', 'wire' ]);
        expect(preview.current()).toMatchObject({ query: 'the', data: 'THE', updating: true });

        await preview.answer(1, 'WIRE');
        expect(preview.current()).toMatchObject({ query: 'wire', data: 'WIRE', updating: false });
    });

    test('a late answer to an old query does not replace the newer one', async () => {
        const preview = renderPreview();

        preview.type('the');
        await preview.wait();
        preview.type('wire');
        await preview.wait();
        await preview.answer(1, 'WIRE');
        await preview.answer(0, 'THE');

        expect(preview.current()).toMatchObject({ query: 'wire', data: 'WIRE' });
    });

    test('erasing the query drops the preview at once', async () => {
        const preview = renderPreview();

        preview.type('the');
        await preview.wait();
        await preview.answer(0, 'THE');
        preview.type('');

        expect(preview.current()).toMatchObject({ query: null, data: undefined, updating: false });
    });

    // Query пам'ятає останнє прев'ю і після стертого поля, і після запиту, що
    // не встиг відповісти: показане мусить називати саме свій запит.
    test('what is shown always names its own query', async () => {
        const preview = renderPreview();

        preview.type('the');
        await preview.wait();
        await preview.answer(0, 'THE');
        preview.type('');
        await preview.wait();

        for (const term of [ 'dune', 'wire' ]) {
            preview.type(term);
            await preview.wait();
            expect(preview.current()).toMatchObject({ query: 'the', data: 'THE', updating: true });
        }
    });

    test('a failure, then a successful retry', async () => {
        const preview = renderPreview();

        preview.type('the');
        await preview.wait();
        await preview.fail(0);
        expect(preview.current()).toMatchObject({ query: 'the', data: undefined, failed: true });

        act(() => {
            preview.current().retry();
        });
        await preview.wait(0);
        expect(queries()).toEqual([ 'the', 'the' ]);

        await preview.answer(1, 'THE');
        expect(preview.current()).toMatchObject({ data: 'THE', failed: false });
    });
});
