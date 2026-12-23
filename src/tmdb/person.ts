import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { id, locale } from './input';
import { loadPerson } from './person.server';

export const personInput = z.object({
    id,
    locale
});

export type PersonInput = z.infer<typeof personInput>;

export const getPerson = createServerFn()
    .validator(personInput)
    .handler(({ data }) => loadPerson(data));

export const personQueryOptions = (input: PersonInput) => queryOptions({
    queryKey: [ 'tmdb', 'person', input ],
    queryFn: ({ signal }) => getPerson({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});
