import { z } from 'zod';

import type { Locale } from '@/lib/locale';

import { countryName } from '../intl.server';

import { text } from './primitives';

// Попап компанії чи мережі (design.md, D5). У мережі TMDB немає ні
// `description`, ні `parent_company` — обидва необов'язкові.

// parent_company буває рядком, об'єктом компанії або null.
const parentCompany = z.union([
    z.string(),
    z.object({ name: text })
]).nullish().transform(value => {
    if (typeof value === 'string') {
        return value.trim() === '' ? null : value;
    }

    return value?.name ?? null;
});

export function organization(kind: 'company' | 'network', locale: Locale) {
    return z.object({
        id: z.number(),
        name: text,
        logo_path: text,
        description: text,
        headquarters: text,
        homepage: text,
        origin_country: text,
        parent_company: parentCompany
    }).transform(raw => ({
        kind,
        id: raw.id,
        name: raw.name ?? '',
        logoPath: raw.logo_path,
        description: raw.description,
        headquarters: raw.headquarters,
        homepage: raw.homepage,
        parentCompany: raw.parent_company,
        // назва країни мовою сторінки, як у фільмів і серіалів (баг 6.2)
        country: raw.origin_country ? countryName(raw.origin_country, locale) : null
    }));
}

export type Organization = z.output<ReturnType<typeof organization>>;
