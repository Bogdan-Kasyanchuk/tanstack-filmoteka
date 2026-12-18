import { Link } from '@tanstack/react-router';

import { ROW_LINK, ROW_TEXT, ROW_TITLE, RowImage } from '@/components/cards/RowFrame';
import Badge from '@/components/ui/Badge';
import { formatYear } from '@/lib/format';
import { m } from '@/paraglide/messages';

import type { Credit } from './filmographyGroups';

type Props = {
    credit: Credit
};

// Рядок фільмографії (spec «Filmography by department»; page-person, D4; дошки
// Person / MobilePerson, `.rowcard`): постер 44, назва в один рядок, «as … · N
// episodes», справа — тип і рік. Увесь рядок — посилання на тайтл; доступне
// ім'я — його текст, тож постер декоративний, а `{ ' ' }` між частинами не дає
// словам злипнутися. Каркас рядка — `RowFrame`, спільний з попапом пошуку.
export default function CreditRow(props: Props) {
    const { card, kind, roles, episodeCount } = props.credit;
    const year = formatYear(card.date);
    const role = roles ? (kind === 'cast' ? m.label_as_character({ character: roles }) : m.label_as_job({ job: roles })) : null;
    const meta = [
        role,
        episodeCount === null ? null : m.count_episodes({ count: episodeCount })
    ].filter(Boolean).join(' · ');

    return (
        <Link
            to={ card.media === 'movie' ? '/movies/$id' : '/tv-shows/$id' }
            params={ { id: card.id } }
            className={ ROW_LINK }
        >
            <RowImage
                kind="poster"
                path={ card.posterPath }
            />
            <span className={ ROW_TEXT }>
                <span className={ ROW_TITLE }>{ card.title }</span>
                { meta ? (
                    <>
                        { ' ' }
                        <span className="line-clamp-2 text-12 font-medium wrap-anywhere text-muted">{ meta }</span>
                    </>
                ) : null }
            </span>
            { ' ' }
            <span className="flex shrink-0 flex-col items-end gap-2">
                <Badge
                    tone="accent"
                    size="sm"
                    className="uppercase"
                >
                    { card.media === 'movie' ? m.media_movie() : m.media_tv() }
                </Badge>
                { year ? (
                    <>
                        { ' ' }
                        <span className="text-12 font-bold text-muted">{ year }</span>
                    </>
                ) : null }
            </span>
        </Link>
    );
}
