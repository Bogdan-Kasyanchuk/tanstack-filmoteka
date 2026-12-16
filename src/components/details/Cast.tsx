import PersonTile from '@/components/cards/PersonTile';
import CardRow from '@/components/ui/CardRow';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { CAST_ROW_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { CastMember } from '@/tmdb/schemas/details';

import { SECTION_ANCHOR } from './DetailsSection';

type Props = {
    cast: CastMember[]
};

// Cast (spec «Cast and crew»; D10): повний злитий список рядом-каруселлю —
// 8 плиток на desktop, 128 на mobile; підпис — персонаж(і). Секцію з h2 дає
// `CardRow`, тут — лише якір табів.
export default function Cast(props: Props) {
    return (
        <div
            id="cast"
            className={ cn(CONTAINER, SECTION_ANCHOR) }
        >
            <CardRow
                title={ m.section_cast() }
                items={ props.cast }
                variant="cast"
                render={ person => (
                    <PersonTile
                        person={ person }
                        subtitle={ person.character }
                        sizes={ CAST_ROW_SIZES }
                    />
                ) }
            />
        </div>
    );
}
