import { Link } from '@tanstack/react-router';

import { ChevronRight, NoImage, Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatScore, formatYear } from '@/lib/format';
import { SIMILAR_POSTER_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { MediaDetails } from '@/tmdb/schemas/media';

type Props = {
    details: MediaDetails
};

// Бейдж картки: mobile — `sm` (20/12), від md — як `md` (24/14), журнал «Бейджі».
const BADGE = cn([
    'uppercase',
    'md:h-6 md:text-14'
]);

// Картка поточного тайтлу на сторінці схожих (page-similar, D6; дошки Similar,
// MobileSimilar).
// - Уся картка — одне посилання на деталі. Доступне ім'я — її текст (назва,
//   бейджі, жанри, «Back to …»), тож постер і фон — `alt=""`. `{ ' ' }` між
//   частинами розділяє слова в імені: у flex пробіли не видимі.
// - Фон — розмитий бекдроп `w300` (`sizes="300px"`: розмиттю більша ширина не
//   потрібна) з градієнтом `bg` зліва. `isolate` + `-z-10` кладуть фон над
//   `bg-panel` картки, але під вміст. Без бекдропа — лише `bg-panel`
//   (Відхилення 1).
// - Розмітка одна: на mobile «Back to …» — під жанрами, від md тіло стає
//   рядком з переносом, і текстовий блок (`basis-75` = 300) відсуває його
//   праворуч, по центру по вертикалі.
export default function SimilarTitleCard(props: Props) {
    const details = props.details;
    const locale = getLocale();
    const year = formatYear(details.date);
    const score = formatScore(details.score, locale);

    return (
        <Link
            to={ details.media === 'movie' ? '/movies/$id' : '/tv-shows/$id' }
            params={ { id: details.id } }
            className={
                cn([
                    'group relative isolate flex items-center gap-3 overflow-hidden rounded-16 border border-white/8 bg-panel p-3 text-text transition hover:border-white/16',
                    'md:gap-5 md:p-5'
                ])
            }
        >
            { details.backdropPath ? (
                <>
                    <span
                        aria-hidden="true"
                        className="absolute -inset-10 -z-10"
                    >
                        <TmdbImage
                            kind="backdrop"
                            path={ details.backdropPath }
                            alt=""
                            sizes="300px"
                            className="size-full object-cover blur-xl saturate-120 brightness-55"
                        />
                    </span>
                    <span
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 bg-linear-to-r from-bg/85 to-bg/60 transition group-hover:from-bg/80 group-hover:to-bg/50"
                    />
                </>
            ) : null }
            <div
                className={
                    cn([
                        'flex aspect-2/3 w-15 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-raised',
                        'md:w-20'
                    ])
                }
            >
                { details.posterPath ? (
                    <TmdbImage
                        kind="poster"
                        path={ details.posterPath }
                        alt=""
                        sizes={ SIMILAR_POSTER_SIZES }
                        className="size-full object-cover"
                        eager
                    />
                ) : (
                    <NoImage
                        size={ 24 }
                        className="text-dim"
                    />
                ) }
            </div>
            <div
                className={
                    cn([
                        'flex min-w-0 flex-1 flex-col gap-2',
                        'md:flex-row md:flex-wrap md:items-center md:gap-5'
                    ])
                }
            >
                <div
                    className={
                        cn([
                            'flex min-w-0 flex-col gap-2',
                            'md:grow md:basis-75 md:gap-3'
                        ])
                    }
                >
                    <span
                        className={
                            cn([
                                'text-24 leading-tight font-bold tracking-[-0.02em] wrap-anywhere',
                                'md:text-32'
                            ])
                        }
                    >
                        { details.title }
                    </span>
                    { ' ' }
                    <span
                        className={
                            cn([
                                'mb-1 flex flex-wrap gap-2',
                                'md:mb-0'
                            ])
                        }
                    >
                        <Badge
                            tone="accent"
                            size="sm"
                            className={ BADGE }
                        >
                            { details.media === 'movie' ? m.media_movie() : m.media_tv_show() }
                        </Badge>
                        { year ? (
                            <>
                                { ' ' }
                                <Badge
                                    tone="neutral"
                                    size="sm"
                                    className={ BADGE }
                                >
                                    { year }
                                </Badge>
                            </>
                        ) : null }
                        { details.adult ? (
                            <>
                                { ' ' }
                                <Badge
                                    tone="adult"
                                    size="sm"
                                    className={ BADGE }
                                >
                                    18+
                                </Badge>
                            </>
                        ) : null }
                        { score ? (
                            <>
                                { ' ' }
                                <Badge
                                    tone="neutral"
                                    size="sm"
                                    className={ BADGE }
                                >
                                    <span className="sr-only">{ m.a11y_rating() }</span>
                                    { ' ' }
                                    <Star
                                        className={
                                            cn([
                                                'size-3',
                                                'md:size-3.5'
                                            ])
                                        }
                                    />
                                    { score }
                                </Badge>
                            </>
                        ) : null }
                    </span>
                    { details.genres.length > 0 ? (
                        <>
                            { ' ' }
                            <span
                                className={
                                    cn([
                                        'text-12 font-medium text-text/80',
                                        'md:text-14'
                                    ])
                                }
                            >
                                { details.genres.join(' • ') }
                            </span>
                        </>
                    ) : null }
                </div>
                { ' ' }
                <span
                    className={
                        cn([
                            'flex items-center gap-2 text-14 leading-normal font-bold text-lamp underline-offset-4 group-hover:underline',
                            'md:text-16'
                        ])
                    }
                >
                    { details.media === 'movie' ? m.action_back_to_movie() : m.action_back_to_show() }
                    <ChevronRight className="transition group-hover:translate-x-1" />
                </span>
            </div>
        </Link>
    );
}
