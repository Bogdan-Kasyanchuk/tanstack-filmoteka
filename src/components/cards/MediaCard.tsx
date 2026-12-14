import { Link } from '@tanstack/react-router';

import { NoImage, Star } from '@/components/icons';
import ImageBadge from '@/components/ui/ImageBadge';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatScore, formatYear } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { MediaCard as MediaCardData } from '@/tmdb/schemas/cards';

import { CARD_LINK, CardCaption, PosterFrame } from './CardFrame';

type Props = {
    card: MediaCardData,
    sizes: string,
    // Перший ряд сітки над згином — LCP.
    priority?: boolean
};

// Картка фільму чи серіалу (D7, spec ui-kit «Media card»; O18 — одна на
// обидва типи). Одне посилання: доступне ім'я — назва, «тип · рік» і
// «Rating 8.0» (пробіли між частинами — окремими вузлами: у flex вони не
// видимі, а в імені розділяють слова). Постер з `alt=""`, щоб назва не звучала двічі (баг 9.3,
// Відхилення 1). Popularity не показуємо.
export default function MediaCard(props: Props) {
    const locale = getLocale();
    const score = formatScore(props.card.score, locale);
    const year = formatYear(props.card.date);
    const type = props.card.media === 'movie' ? m.media_movie() : m.media_tv();

    return (
        <Link
            to={ props.card.media === 'movie' ? '/movies/$id' : '/tv-shows/$id' }
            params={ { id: String(props.card.id) } }
            className={ CARD_LINK }
        >
            <PosterFrame>
                { props.card.posterPath ? (
                    <TmdbImage
                        kind="poster"
                        path={ props.card.posterPath }
                        alt=""
                        sizes={ props.sizes }
                        priority={ props.priority }
                        className="size-full object-cover"
                    />
                ) : (
                    <NoPoster title={ props.card.title } />
                ) }
                { score ? (
                    <ImageBadge
                        tone="dark"
                        className={
                            cn([
                                'absolute top-1 left-1',
                                'md:top-2 md:left-2'
                            ])
                        }
                    >
                        <span className="sr-only">{ m.a11y_rating() }</span>
                        { ' ' }
                        <Star
                            className={
                                cn([
                                    'size-2.5',
                                    'md:size-3'
                                ])
                            }
                        />
                        { score }
                    </ImageBadge>
                ) : null }
                { props.card.adult ? (
                    <ImageBadge
                        tone="adult"
                        className={
                            cn([
                                'absolute top-1 right-1',
                                'md:top-2 md:right-2'
                            ])
                        }
                    >
                        18+
                    </ImageBadge>
                ) : null }
            </PosterFrame>
            <CardCaption
                title={ props.card.title }
                meta={ year ? `${ type } · ${ year }` : type }
            />
        </Link>
    );
}

type NoPosterProps = {
    title: string
};

// Заглушка без постера: іконка й назва. Прихована — назва вже є в підписі.
function NoPoster(props: NoPosterProps) {
    return (
        <div
            aria-hidden="true"
            className="flex size-full flex-col items-center justify-center gap-3 rounded-12 border border-white/6 bg-linear-160 from-raised to-surface px-3 text-center"
        >
            <NoImage className="text-dim" />
            <span
                className={
                    cn([
                        'line-clamp-4 text-14 leading-tight font-bold text-muted wrap-anywhere',
                        'md:text-16'
                    ])
                }
            >
                { props.title }
            </span>
        </div>
    );
}
