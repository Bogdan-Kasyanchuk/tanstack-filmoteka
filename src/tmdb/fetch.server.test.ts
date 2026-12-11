import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, delay, http } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { z } from 'zod';

import { env } from '@/env.server';

import { server } from '../../tests/setup';

import { TMDB_TIMEOUT_MS, TmdbError, fetchTmdb } from './fetch.server';

const MOVIE = `${ env.TMDB_API_URL }/movie/550`;

const schema = z.object({
    id: z.number(),
    title: z.string()
});

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

// Ключ не має вийти ні в повідомлення, ні в стек, ні в причину (design.md, D3).
function expectNoKey(error: unknown) {
    const parts = error instanceof Error
        ? [ error.message, error.stack, String(error.cause) ]
        : [ JSON.stringify(error) ];

    for (const part of parts) {
        expect(part ?? '').not.toContain(env.TMDB_API_KEY);
    }
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('fetchTmdb request', () => {
    test('sends the key, the TMDB language and the params', async () => {
        let url: URL | undefined;

        server.use(http.get(MOVIE, ({ request }) => {
            url = new URL(request.url);

            return HttpResponse.json({ id: 550, title: 'Бійцівський клуб' });
        }));

        await fetchTmdb('movie/550', {
            schema,
            locale: 'uk',
            params: { append_to_response: 'credits', page: 2 }
        });

        expect(url?.searchParams.get('api_key')).toBe(env.TMDB_API_KEY);
        expect(url?.searchParams.get('language')).toBe('uk-UA');
        expect(url?.searchParams.get('append_to_response')).toBe('credits');
        expect(url?.searchParams.get('page')).toBe('2');
    });

    test('sends no language without a locale and skips undefined params', async () => {
        let url: URL | undefined;

        server.use(http.get(MOVIE, ({ request }) => {
            url = new URL(request.url);

            return HttpResponse.json({ id: 550, title: 'Fight Club' });
        }));

        await fetchTmdb('movie/550', { schema, params: { page: undefined } });

        expect(url?.searchParams.has('language')).toBe(false);
        expect(url?.searchParams.has('page')).toBe(false);
    });

    test('returns the schema output, without fields the schema does not name', async () => {
        server.use(http.get(MOVIE, () => {
            return HttpResponse.json({ id: 550, title: 'Fight Club', popularity: 61.4 });
        }));

        await expect(fetchTmdb('movie/550', { schema, locale: 'en' }))
            .resolves.toEqual({ id: 550, title: 'Fight Club' });
    });

    test('gives TMDB 8 seconds by default', () => {
        expect(TMDB_TIMEOUT_MS).toBe(8000);
    });
});

describe('fetchTmdb failures', () => {
    test('404 becomes a not-found signal', async () => {
        server.use(http.get(MOVIE, () => {
            return HttpResponse.json({ status_code: 34, success: false }, { status: 404 });
        }));

        const error = await failureOf(fetchTmdb('movie/550', { schema, locale: 'en' }));

        expect(isNotFound(error)).toBe(true);
        expectNoKey(error);
    });

    test('other error statuses become TmdbError with the status', async () => {
        server.use(http.get(MOVIE, () => {
            return HttpResponse.json({ status_code: 11 }, { status: 500 });
        }));

        const error = await failureOf(fetchTmdb('movie/550', { schema, locale: 'en' }));

        expect(error).toBeInstanceOf(TmdbError);
        expect(error).toMatchObject({ status: 500, path: 'movie/550', message: 'TMDB 500 movie/550' });
        expectNoKey(error);
    });

    test('a hanging TMDB becomes TmdbError 504 after the timeout', async () => {
        server.use(http.get(MOVIE, async () => {
            await delay('infinite');
        }));

        const error = await failureOf(fetchTmdb('movie/550', { schema, locale: 'en', timeoutMs: 20 }));

        expect(error).toBeInstanceOf(TmdbError);
        expect(error).toMatchObject({ status: 504 });
        expectNoKey(error);
    });

    test('a network failure becomes TmdbError 502', async () => {
        server.use(http.get(MOVIE, () => {
            return HttpResponse.error();
        }));

        const error = await failureOf(fetchTmdb('movie/550', { schema, locale: 'en' }));

        expect(error).toBeInstanceOf(TmdbError);
        expect(error).toMatchObject({ status: 502 });
        expectNoKey(error);
    });

    test('a response of unexpected shape becomes TmdbError 502 and is logged by path', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});

        server.use(http.get(MOVIE, () => {
            return HttpResponse.json({ id: '550' });
        }));

        const error = await failureOf(fetchTmdb('movie/550', { schema, locale: 'en' }));

        expect(error).toBeInstanceOf(TmdbError);
        expect(error).toMatchObject({ status: 502 });
        expectNoKey(error);

        const logged = log.mock.calls.flat().join(' ');

        expect(logged).toContain('movie/550');
        expect(logged).not.toContain(env.TMDB_API_KEY);
    });
});
