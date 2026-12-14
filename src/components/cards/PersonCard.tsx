import { Link } from '@tanstack/react-router';

import TmdbImage from '@/components/ui/TmdbImage';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { PersonCard as PersonCardData } from '@/tmdb/schemas/cards';

import { CARD_LINK, CardCaption, PosterFrame } from './CardFrame';
import Initials from './Initials';

type Props = {
    card: PersonCardData,
    sizes: string,
    priority?: boolean
};

// Картка людини в сітці (D7, spec ui-kit «Person cards»): каркас медіа-картки,
// фото 2:3 і «Person · відділ» підписом TMDB мовою сторінки.
export default function PersonCard(props: Props) {
    const type = m.media_person();

    return (
        <Link
            to="/people/$id"
            params={ { id: String(props.card.id) } }
            className={ CARD_LINK }
        >
            <PosterFrame>
                { props.card.profilePath ? (
                    <TmdbImage
                        kind="profile"
                        path={ props.card.profilePath }
                        alt=""
                        sizes={ props.sizes }
                        priority={ props.priority }
                        className="size-full object-cover"
                    />
                ) : (
                    <Initials name={ props.card.name } />
                ) }
            </PosterFrame>
            <CardCaption
                title={ props.card.name }
                meta={ props.card.department ? `${ type } · ${ departmentLabel(props.card.department) }` : type }
            />
        </Link>
    );
}
