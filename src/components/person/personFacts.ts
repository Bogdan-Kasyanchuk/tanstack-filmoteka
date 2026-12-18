import type { Fact } from '@/components/details/detailsFacts';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/locale';
import { m } from '@/paraglide/messages';
import type { Person } from '@/tmdb/schemas/person';

// Інші імена — усі, через « · » (дошка Person).
const NAME_SEPARATOR = ' · ';

// Рядки фактів біля Biography (spec «Biography and facts»; page-person, D3).
// Невідоме значення рядка не дає. Дати — по половині ширини, решта — на всю:
// місце народження, імена й адреса сайту бувають довгі.
export function personFacts(person: Person, locale: Locale): Fact[] {
    const options = { locale };
    const birthday = formatDate(person.birthday, locale);
    const deathday = formatDate(person.deathday, locale);
    const facts: Fact[] = [];

    if (birthday) {
        facts.push({ key: 'birthday', label: m.fact_birthday({}, options), value: birthday });
    }

    if (deathday) {
        facts.push({ key: 'deathday', label: m.fact_deathday({}, options), value: deathday });
    }

    if (person.placeOfBirth) {
        facts.push({ key: 'place-of-birth', label: m.fact_place_of_birth({}, options), value: person.placeOfBirth, wide: true });
    }

    if (person.alsoKnownAs.length > 0) {
        facts.push({ key: 'also-known-as', label: m.fact_also_known_as({}, options), value: person.alsoKnownAs.join(NAME_SEPARATOR), wide: true });
    }

    if (person.homepage) {
        facts.push({ key: 'website', label: m.fact_website({}, options), href: person.homepage, wide: true });
    }

    return facts;
}
