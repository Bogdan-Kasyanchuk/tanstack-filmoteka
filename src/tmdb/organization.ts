import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { id, locale } from './input';
import { loadOrganization } from './organization.server';

export const organizationInput = z.object({
    kind: z.enum([ 'company', 'network' ]),
    id,
    locale
});

export type OrganizationInput = z.infer<typeof organizationInput>;

export const getOrganization = createServerFn()
    .validator(organizationInput)
    .handler(({ data }) => loadOrganization(data));

export const organizationQueryOptions = (input: OrganizationInput) => queryOptions({
    queryKey: [ 'tmdb', 'organization', input ],
    queryFn: ({ signal }) => getOrganization({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});
