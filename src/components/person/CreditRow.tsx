import { Link } from '@tanstack/react-router';

import { NoImage } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatYear } from '@/lib/format';
import { CREDIT_POSTER_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';

import type { Credit } from './filmographyGroups';

type Props = {
    credit: Credit
};

// Рядок фільмографії (spec «Filmography by department»; page-person, D4; дошки
// Person / MobilePerson, `.rowcard`): постер 44, назва в один рядок, «as … · N
// episodes», справа — тип і рік. Увесь рядок — посилання на тайтл; доступне
// ім'я — його текст, тож постер декоративний, а `{ ' ' }` між частинами не дає
// словам злипнутися.
//
// Обводка фокуса — всередину: розгорнуті рядки мають `content-visibility`
// (`credit-lazy`), і все за межами рядка браузер обрізав би.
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
            className={
                cn([
                    'flex w-full min-w-0 items-center gap-2 rounded-12 border border-white/6 bg-surface p-2 text-text transition hover:border-white/12 hover:bg-raised focus-visible:-outline-offset-2',
                    'md:gap-3 md:p-3'
                ])
            }
        >
            <span className="flex aspect-2/3 w-11 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-raised">
                { card.posterPath ? (
                    <TmdbImage
                        kind="poster"
                        path={ card.posterPath }
                        alt=""
                        sizes={ CREDIT_POSTER_SIZES }
                        className="size-full object-cover"
                    />
                ) : (
                    <NoImage
                        size={ 20 }
                        className="text-dim"
                    />
                ) }
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span
                    className={
                        cn([
                            'truncate text-14 font-bold',
                            'md:text-16'
                        ])
                    }
                >
                    { card.title }
                </span>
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
