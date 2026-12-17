import { m } from '@/paraglide/messages';
import type { CrewDepartment, CrewPerson } from '@/tmdb/schemas/details';

// Ключові посади й Crew модалки епізоду (page-season-episode-modal, D7).

// Посади TMDB (`job`) під кожним підписом Overview, у порядку дошки.
// `Story` до «Written by» не входить: на дошці це окремий рядок у Crew.
const KEY_CREW = [
    { label: () => m.field_directed_by(), jobs: [ 'Director' ] },
    { label: () => m.field_written_by(), jobs: [ 'Writer', 'Teleplay', 'Screenplay' ] },
    { label: () => m.field_director_of_photography(), jobs: [ 'Director of Photography' ] }
] as const;

export type KeyCrew = {
    label: string,
    names: string
};

// «Directed by: Vince Gilligan» — людина один раз на підпис, кілька — через
// кому; підпис без людей не повертається.
export function episodeKeyCrew(crew: CrewDepartment[]): KeyCrew[] {
    const people = crew.flatMap(department => department.people);

    return KEY_CREW.flatMap(entry => {
        const names = [ ...new Set(people
            .filter(person => person.jobs.some(job => (entry.jobs as readonly string[]).includes(job)))
            .map(person => person.name)) ];

        return names.length > 0 ? [ { label: entry.label(), names: names.join(', ') } ] : [];
    });
}

// Crew модалки — список як Cast (журнал): рядок на людину, посади з усіх
// відділів через кому, порядок людей і посад — перша поява.
export function episodeCrewRows(crew: CrewDepartment[]): CrewPerson[] {
    const rows = new Map<string, CrewPerson>();

    for (const person of crew.flatMap(department => department.people)) {
        const row = rows.get(person.key);

        if (!row) {
            rows.set(person.key, { ...person, jobs: [ ...person.jobs ] });

            continue;
        }

        for (const job of person.jobs) {
            if (!row.jobs.includes(job)) {
                row.jobs.push(job);
            }
        }
    }

    return [ ...rows.values() ];
}
