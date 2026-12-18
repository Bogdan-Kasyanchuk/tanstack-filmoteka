import { Link } from '@tanstack/react-router';

import Initials from '@/components/cards/Initials';
import { ROW_LINK, ROW_TEXT, ROW_TITLE, RowImage } from '@/components/cards/RowFrame';
import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import { formatScore, formatYear } from '@/lib/format';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Card } from '@/tmdb/schemas/cards';

import Highlight from './Highlight';
import { CARD_ROUTES } from './searchTypes';

type Props = {
    card: Card,
    // Запит, збіг з яким виділити в назві; у трендах його немає.
    query?: string
};

// Рядок попапа пошуку (spec «Search preview in the popup»; D8; дошки `.rc`):
// картинка 44, назва зі збігом, «тип · рік» (для людини — «тип · відділ»),
// праворуч рейтинг. Увесь рядок — посилання, доступне ім'я — його текст.
export default function SearchRow(props: Props) {
    const { card } = props;
    const person = card.media === 'person';
    const title = person ? card.name : card.title;
    const type = { movie: m.media_movie, tv: m.media_tv, person: m.media_person }[ card.media ]();
    const detail = person ? (card.department && departmentLabel(card.department)) : formatYear(card.date);
    const score = person ? null : formatScore(card.score, getLocale());

    return (
        <Link
            to={ CARD_ROUTES[ card.media ] }
            params={ { id: card.id } }
            className={ ROW_LINK }
        >
            <RowImage
                kind={ person ? 'profile' : 'poster' }
                path={ person ? card.profilePath : card.posterPath }
                fallback={ person ? (
                    <Initials
                        name={ title }
                        size="avatar"
                    />
                ) : undefined }
            />
            <span className={ ROW_TEXT }>
                <span className={ ROW_TITLE }>
                    <Highlight
                        text={ title }
                        query={ props.query ?? '' }
                    />
                </span>
                { ' ' }
                <span className="text-12 font-medium text-muted">{ detail ? `${ type } · ${ detail }` : type }</span>
            </span>
            { score ? (
                <>
                    { ' ' }
                    <Badge
                        tone="neutral"
                        size="sm"
                        className="shrink-0"
                    >
                        <span className="sr-only">{ m.a11y_rating() }</span>
                        { ' ' }
                        <Star className="size-3" />
                        { score }
                    </Badge>
                </>
            ) : null }
        </Link>
    );
}
