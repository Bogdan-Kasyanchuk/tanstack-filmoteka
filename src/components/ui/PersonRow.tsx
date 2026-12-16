import { Link } from '@tanstack/react-router';

import Initials from '@/components/cards/Initials';

import TmdbImage from './TmdbImage';

type Props = {
    person: {
        id: number,
        name: string,
        profilePath: string | null
    },
    // Посада чи кілька посад через кому; без нього — лише ім'я (Creators).
    subtitle?: string | null
};

// Рядок людини (spec ui-kit «Person rows»; page-movie-tv-details, D10;
// дошки `.prow`): аватар 44 р12, ім'я 14/700, підпис 12/500. Посилання на
// сторінку людини; доступне ім'я — ім'я разом із підписом. Фото декоративне.
// Його беруть Crew і Creators, у зміні 9 — модалка епізоду.
export default function PersonRow(props: Props) {
    return (
        <Link
            to="/people/$id"
            params={ { id: String(props.person.id) } }
            className="flex min-w-0 items-center gap-3 rounded-12 text-text transition-opacity hover:opacity-70 focus-visible:outline-offset-4"
        >
            <span className="size-11 shrink-0 overflow-hidden rounded-12 bg-panel">
                { props.person.profilePath ? (
                    <TmdbImage
                        kind="profile"
                        path={ props.person.profilePath }
                        alt=""
                        sizes="44px"
                        className="size-full object-cover"
                    />
                ) : (
                    <Initials
                        name={ props.person.name }
                        size="avatar"
                    />
                ) }
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-14 font-bold wrap-anywhere">{ props.person.name }</span>
                { props.subtitle ? (
                    <>
                        { ' ' }
                        <span className="text-12 font-medium text-muted">{ props.subtitle }</span>
                    </>
                ) : null }
            </span>
        </Link>
    );
}
