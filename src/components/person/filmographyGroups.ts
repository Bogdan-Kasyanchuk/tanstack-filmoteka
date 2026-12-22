import { m } from '@/paraglide/messages';
import type { MediaCard } from '@/tmdb/schemas/cards';
import type { Person } from '@/tmdb/schemas/person';

export type Credit = {
    card: MediaCard,
    // `cast` — персонажі («as Magneto»), `crew` — посади («as Producer»).
    kind: 'cast' | 'crew',
    roles: string | null,
    // Лише серіали, коли TMDB знає.
    episodeCount: number | null
};

export type CreditGroup = {
    key: string,
    // Відділ, як його дала TMDB; підпис мовою сторінки — `departmentLabel`.
    department: string,
    credits: Credit[]
};

// «as Magneto», «as Producer»; невідома роль — `null`.
export function creditRole({ kind, roles }: Credit) {
    if (!roles) {
        return null;
    }

    return kind === 'cast' ? m.label_as_character({ character: roles }) : m.label_as_job({ job: roles });
}

const ACTING = 'Acting';

// Фільмографія за справжніми відділами (spec «Filmography by department»;
// page-person, D4; баг 5.5): ролі — «Acting», crew — відділи TMDB.
//
// Порядок: відділ, яким людина відома, далі Acting, далі решта за кількістю
// тайтлів. Останнє, як і сортування тайтлів та злиття ролей, уже зробили дані
// (`schemas/person.ts`), а `sort` стабільний — тож тут лише перші два місця.
export function filmographyGroups(person: Pick<Person, 'department' | 'filmography'>): CreditGroup[] {
    const { cast, crew } = person.filmography;

    const acting: CreditGroup = {
        key: 'cast',
        department: ACTING,
        credits: cast.map(credit => ({
            card: credit,
            kind: 'cast',
            roles: credit.character,
            episodeCount: credit.episodeCount
        }))
    };

    const departments = crew.map((group): CreditGroup => ({
        key: `crew-${ group.department }`,
        department: group.department,
        credits: group.credits.map(credit => ({
            card: credit,
            kind: 'crew',
            roles: credit.jobs.length > 0 ? credit.jobs.join(', ') : null,
            episodeCount: credit.episodeCount
        }))
    }));

    const rank = (group: CreditGroup) => {
        if (group.department === person.department) {
            return 0;
        }

        return group.department === ACTING ? 1 : 2;
    };

    return [ acting, ...departments ]
        .filter(group => group.credits.length > 0)
        .sort((a, b) => rank(a) - rank(b));
}
