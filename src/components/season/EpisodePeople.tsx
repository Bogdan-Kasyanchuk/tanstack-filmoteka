import PersonRow from '@/components/ui/PersonRow';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { CrewPerson } from '@/tmdb/schemas/details';
import type { EpisodeCastMember } from '@/tmdb/schemas/tv';

import { episodeCrewRows } from './episodeCrew';
import EpisodePanelTitle from './EpisodePanelTitle';

type Props = {
    cast: EpisodeCastMember[],
    crew: Parameters<typeof episodeCrewRows>[ 0 ]
};

// Таб Cast & crew модалки епізоду (spec «Episode modal content»; D7; дошки
// EpisodeModalCast / MobileEpisodeModal): «Cast» — постійні, потім гості з
// «Guest»; «Crew» — рядок на людину з усіма посадами через кому (журнал:
// «Crew — список як Cast»). Рядки — `PersonRow` (аватар 44), сітка 3 колонки
// від md, стовпчик на mobile. Порожній список не показується.
export default function EpisodePeople(props: Props) {
    const crew = episodeCrewRows(props.crew);

    return (
        <div className="flex flex-col gap-5">
            { props.cast.length > 0 ? (
                <PeopleGroup
                    title={ m.section_cast() }
                    rows={ props.cast.map(member => ({
                        key: member.key,
                        person: member,
                        subtitle: guestSubtitle(member)
                    })) }
                />
            ) : null }
            { crew.length > 0 ? (
                <PeopleGroup
                    title={ m.section_crew() }
                    rows={ crew.map((person: CrewPerson) => ({
                        key: person.key,
                        person,
                        subtitle: person.jobs.length > 0 ? person.jobs.join(', ') : null
                    })) }
                />
            ) : null }
        </div>
    );
}

// Роль, у гостя — ще й «Guest»: «Jesse Pinkman», «Krazy-8 · Guest», «Guest».
function guestSubtitle(member: EpisodeCastMember) {
    if (!member.guest) {
        return member.character;
    }

    return member.character ? `${ member.character } · ${ m.label_guest() }` : m.label_guest();
}

type GroupProps = {
    title: string,
    rows: { key: string, person: { id: number, name: string, profilePath: string | null }, subtitle: string | null }[]
};

function PeopleGroup(props: GroupProps) {
    return (
        <section className="flex flex-col gap-3">
            <EpisodePanelTitle>{ props.title }</EpisodePanelTitle>
            <ul
                className={
                    cn([
                        'grid gap-x-5 gap-y-3',
                        'md:grid-cols-3'
                    ])
                }
            >
                { props.rows.map(row => (
                    <li
                        key={ row.key }
                        className="min-w-0"
                    >
                        <PersonRow
                            person={ row.person }
                            subtitle={ row.subtitle }
                        />
                    </li>
                )) }
            </ul>
        </section>
    );
}
