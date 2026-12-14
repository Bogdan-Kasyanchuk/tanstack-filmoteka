import { Link } from '@tanstack/react-router';

import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';

import Initials from './Initials';

type Props = {
    person: {
        id: number,
        name: string,
        profilePath: string | null
    },
    // Роль, посада чи відділ — від сторінки.
    subtitle: string | null,
    sizes: string
};

// Плитка людини в рядах Cast і Trending people (D7, дошки Main / Mobile,
// `.pc`): фото 3:4, на hover — рамка лампи всередину. Ширину задає ряд
// (зміна 6).
export default function PersonTile(props: Props) {
    return (
        <Link
            to="/people/$id"
            params={ { id: String(props.person.id) } }
            className="group flex min-w-0 flex-col gap-2 rounded-16 text-text transition hover:text-white focus-visible:outline-offset-4"
        >
            <div className="relative aspect-3/4 overflow-hidden rounded-16 bg-panel group-hover:outline-2 group-hover:-outline-offset-2 group-hover:outline-lamp">
                { props.person.profilePath ? (
                    <TmdbImage
                        kind="profile"
                        path={ props.person.profilePath }
                        alt=""
                        sizes={ props.sizes }
                        className="size-full object-cover"
                    />
                ) : (
                    <Initials name={ props.person.name } />
                ) }
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
                <span
                    className={
                        cn([
                            'line-clamp-2 text-12 leading-[1.3] font-bold wrap-anywhere',
                            'md:text-16'
                        ])
                    }
                >
                    { props.person.name }
                </span>
                { ' ' }
                { props.subtitle ? <span className="truncate text-12 font-medium text-muted">{ props.subtitle }</span> : null }
            </div>
        </Link>
    );
}
