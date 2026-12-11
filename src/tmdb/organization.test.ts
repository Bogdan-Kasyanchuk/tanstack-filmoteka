import { hashKey } from '@tanstack/react-query';
import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/env.server';

import { readFixture } from '../../tests/fixtures/tmdb/lookup';
import { server } from '../../tests/setup';

import { cacheFor } from './cache.server';
import { FRESHNESS } from './freshness';
import { organizationInput, organizationQueryOptions } from './organization';
import { loadOrganization } from './organization.server';

vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const regency = { kind: 'company', id: 508, locale: 'uk' } as const;
const amc = { kind: 'network', id: 174, locale: 'uk' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

function serveCompany(change: Record<string, unknown>) {
    server.use(http.get(`${ env.TMDB_API_URL }/company/508`, () => {
        return HttpResponse.json({ ...readFixture('company-508.uk.json'), ...change });
    }));
}

test('input: company or network', () => {
    expect(organizationInput.safeParse(regency).success).toBe(true);
    expect(organizationInput.safeParse({ ...regency, kind: 'studio' }).success).toBe(false);
});

describe('loadOrganization', () => {
    test('a company: empty description → null, no parent → null, country in Ukrainian', async () => {
        expect(await loadOrganization(regency)).toEqual({
            kind: 'company',
            id: 508,
            name: 'Regency Enterprises',
            logoPath: '/4sGWXoboEkWPphI6es6rTmqkCBh.png',
            description: null,
            headquarters: 'West Hollywood, California, USA',
            homepage: 'http://www.newregency.com/',
            parentCompany: null,
            country: 'Сполучені Штати'
        });
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('a network has no description and no parent company', async () => {
        expect(await loadOrganization(amc)).toMatchObject({
            kind: 'network',
            name: 'AMC',
            description: null,
            parentCompany: null,
            country: 'Сполучені Штати'
        });
    });

    test('parent_company as an object gives its name', async () => {
        serveCompany({ parent_company: { id: 1, name: 'Parent Pictures', logo_path: null } });

        expect((await loadOrganization(regency)).parentCompany).toBe('Parent Pictures');
    });

    test('parent_company as a string is the name itself', async () => {
        serveCompany({ parent_company: 'Parent Pictures' });

        expect((await loadOrganization(regency)).parentCompany).toBe('Parent Pictures');
    });

    test('an unknown organization is not found', async () => {
        expect(isNotFound(await failureOf(loadOrganization({ ...regency, id: 99999999 })))).toBe(true);
    });
});

test('query options: kind tells company and network apart; details freshness', () => {
    expect(hashKey(organizationQueryOptions(regency).queryKey))
        .not.toBe(hashKey(organizationQueryOptions({ ...regency, kind: 'network' }).queryKey));
    expect(organizationQueryOptions(regency).staleTime).toBe(FRESHNESS.details.staleTime);
});
