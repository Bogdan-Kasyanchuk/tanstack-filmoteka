import { describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';

import { personFacts } from './personFacts';

// spec «Biography and facts»; page-person, D3.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

describe('personFacts', () => {
    test('a living person in English: no Deathday, no WebSite', async () => {
        expect(personFacts(await loadPerson({ id: 17288, locale: 'en' }), 'en')).toEqual([
            { key: 'birthday', label: 'Birthday', value: 'April 2, 1977' },
            { key: 'place-of-birth', label: 'Place of birth', value: 'Heidelberg, Baden-Württemberg, West Germany [now Germany]', wide: true },
            { key: 'also-known-as', label: 'Also known as', value: 'Michael John Edward Fassbender', wide: true }
        ]);
    });

    test('labels and the date in Ukrainian', async () => {
        const facts = personFacts(await loadPerson({ id: 17288, locale: 'uk' }), 'uk');

        expect(facts.map(fact => fact.label)).toEqual([ 'Дата народження', 'Місце народження', 'Також відомі як' ]);
        expect(facts[ 0 ]).toMatchObject({ value: '2 квітня 1977 р.' });
    });

    test('every fact, in order; all other names; the site is a link', async () => {
        const person = await loadPerson({ id: 17288, locale: 'en' });
        const facts = personFacts({
            ...person,
            deathday: '2050-01-31',
            alsoKnownAs: [ 'Michael Fassbinder', 'マイケル・ファスベンダー' ],
            homepage: 'https://example.com'
        }, 'en');

        expect(facts.map(fact => fact.key)).toEqual([ 'birthday', 'deathday', 'place-of-birth', 'also-known-as', 'website' ]);
        expect(facts[ 1 ]).toEqual({ key: 'deathday', label: 'Deathday', value: 'January 31, 2050' });
        expect(facts[ 3 ]).toMatchObject({ value: 'Michael Fassbinder · マイケル・ファスベンダー' });
        expect(facts[ 4 ]).toEqual({ key: 'website', label: 'WebSite', href: 'https://example.com', wide: true });
    });

    test('unknown facts give no rows', async () => {
        const person = await loadPerson({ id: 17288, locale: 'en' });

        expect(personFacts({ ...person, birthday: null, deathday: null, placeOfBirth: null, alsoKnownAs: [], homepage: null }, 'en')).toEqual([]);
    });
});
