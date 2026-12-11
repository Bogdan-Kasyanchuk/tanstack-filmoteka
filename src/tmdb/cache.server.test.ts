import { beforeEach, describe, expect, test, vi } from 'vitest';

import { cacheFor } from './cache.server';

// Заголовки «поточної відповіді» Start живуть у контексті запиту, якого в
// Vitest немає. Підміняємо їх одним Headers на тест.
const response = vi.hoisted(() => {
    return { headers: new Headers() };
});

vi.mock('@tanstack/react-start/server', () => {
    return {
        getResponseHeader: (name: string) => response.headers.get(name) ?? undefined,
        setResponseHeader: (name: string, value: string) => {
            response.headers.set(name, value);
        }
    };
});

beforeEach(() => {
    response.headers = new Headers();
});

function cdn() {
    return response.headers.get('Netlify-CDN-Cache-Control');
}

describe('cacheFor', () => {
    test('details: CDN keeps it for a day, durable, with a week of stale-while-revalidate', () => {
        cacheFor('details');

        expect(cdn()).toBe('public, durable, s-maxage=86400, stale-while-revalidate=604800');
    });

    test('the browser never caches the response itself — Query does', () => {
        cacheFor('details');

        expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
    });

    test('details, then list: the shorter list wins', () => {
        cacheFor('details');
        cacheFor('list');

        expect(cdn()).toBe('public, durable, s-maxage=3600, stale-while-revalidate=86400');
    });

    test('list, then details: stays at the shorter list', () => {
        cacheFor('list');
        cacheFor('details');

        expect(cdn()).toBe('public, durable, s-maxage=3600, stale-while-revalidate=86400');
    });

    test('search over anything: the CDN does not store it', () => {
        cacheFor('details');
        cacheFor('search');

        expect(cdn()).toBe('no-store');
    });

    test('anything after search: still not stored', () => {
        cacheFor('search');
        cacheFor('list');

        expect(cdn()).toBe('no-store');
        expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
    });
});
