import { cacheFor } from './cache.server';
import { fetchTmdb } from './fetch.server';
import type { OrganizationInput } from './organization';
import { type Organization, organization } from './schemas/organization';

export async function loadOrganization(input: OrganizationInput): Promise<Organization> {
    const result = await fetchTmdb(`${ input.kind }/${ input.id }`, {
        schema: organization(input.kind, input.locale),
        locale: input.locale
    });

    cacheFor('details');

    return result;
}
