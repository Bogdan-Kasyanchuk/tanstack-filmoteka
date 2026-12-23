import { useHydrated } from '@tanstack/react-router';

import Badge from '@/components/ui/Badge';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ButtonLink from '@/components/ui/ButtonLink';
import { CONTAINER, buttonClasses } from '@/components/ui/classes';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatNumber, formatRuntime, formatScore, formatYear } from '@/lib/format';
import { isPlainClick } from '@/lib/plainClick';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { MediaDetails } from '@/tmdb/schemas/media';

import HeroCreators from './HeroCreators';
import HeroPoster from './HeroPoster';
import ScoreRing from './ScoreRing';
import SocialLinks from './SocialLinks';
import StatTile from './StatTile';

type Props = {
    details: MediaDetails,
    // «Watch trailer» після гідратації відкриває програвач з першим відео.
    onWatchTrailer: () => void
};

// Бейджі hero: 20/12 на mobile, 24/14 від md.
const BADGE = cn([
    'uppercase',
    'md:h-6 md:text-14'
]);

// Hero сторінки деталей (spec «Details hero», «Details statistics»;
// page-movie-tv-details, D9; дошки Detail / MobileDetail / TVShow / MobileTV).
//
// - Бекдроп — декор під затемненням (`hero-shade`): `alt=""`, ≤ w1280
//   (`kind="backdrop"`), низький пріоритет, але одразу — він нагорі. На mobile
//   — смуга 240 згори (на дошці 300 разом з хедером), від md — на весь hero.
// - Одна розмітка на обидві ширини. Mobile — сітка: ряд [постер 136 + бейджі,
//   назва], під ним на всю ширину плитки, жанри, соцмережі, творці, кнопки.
//   Від md — постер 350 і колонка інфо поруч, низ інфо — по низу постера.
//   Колонка інфо на mobile — `contents`, тож її частини стають клітинками сітки.
// - Відступи згори — мінус хедер 60 (Відхилення 2): дошка рахує їх від верху
//   екрана під абсолютним хедером.
// - «Watch trailer» — якір `#videos`: без JS веде до відео, після гідратації
//   звичайний клік відкриває програвач. Немає відео — немає кнопки.
// - Невідоме (рік, слоган, оцінка, тривалість, жанри, соцмережі) не дає
//   порожніх елементів.
export default function DetailsHero(props: Props) {
    const details = props.details;
    const locale = getLocale();
    const hydrated = useHydrated();
    const tv = details.media === 'tv' ? details : null;
    const creators = tv?.creators ?? [];
    const year = formatYear(details.date);
    const score = formatScore(details.score, locale);
    const stats = tv ? [
        { key: 'seasons', value: formatNumber(tv.numberOfSeasons, locale), label: m.label_seasons_count({ count: tv.numberOfSeasons ?? 0 }) },
        { key: 'episodes', value: formatNumber(tv.numberOfEpisodes, locale), label: m.label_episodes_count({ count: tv.numberOfEpisodes ?? 0 }) }
    ] : [
        { key: 'runtime', value: details.media === 'movie' ? formatRuntime(details.runtime, locale) : null, label: m.label_runtime() }
    ];
    const visibleStats = stats.filter(stat => stat.value !== null).length;
    const hasTrailer = details.videos.length > 0;

    return (
        <section
            className="relative overflow-hidden"
            data-tilt-area
        >
            <div
                aria-hidden="true"
                className={
                    cn([
                        'absolute inset-x-0 top-0 h-60',
                        'md:bottom-0 md:h-auto'
                    ])
                }
            >
                <TmdbImage
                    kind="backdrop"
                    path={ details.backdropPath }
                    alt=""
                    sizes="100vw"
                    className={
                        cn([
                            'size-full object-cover object-[60%_center]',
                            'md:object-[center_30%]'
                        ])
                    }
                    eager
                />
                <div className="absolute inset-0 hero-shade" />
            </div>
            <div
                className={
                    cn([
                        CONTAINER,
                        'relative pt-4',
                        'md:pt-8 md:pb-5'
                    ])
                }
            >
                <Breadcrumbs
                    items={ [
                        details.media === 'movie' ? { label: m.nav_movies(), to: '/movies' } : { label: m.nav_tv_shows(), to: '/tv-shows' },
                        { label: details.title }
                    ] }
                    overImage
                />
                <div
                    className={
                        cn([
                            'mt-5 grid grid-cols-[136px_minmax(0,1fr)] gap-5',
                            'md:mt-5 md:flex md:items-end md:gap-10'
                        ])
                    }
                >
                    <HeroPoster
                        posterPath={ details.posterPath }
                        title={ details.title }
                    />
                    <div
                        className={
                            cn(
                                [
                                    'contents',
                                    'md:relative md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-5'
                                ],
                                { 'xl:pr-70': creators.length > 0 }
                            )
                        }
                    >
                        { /* `self-end` — до низу постера в сітці mobile; від md батько —
                            flex-стовпчик, і там він зсунув би блок праворуч. */ }
                        <div
                            className={
                                cn([
                                    'col-start-2 flex flex-col gap-5 self-end',
                                    'md:self-auto'
                                ])
                            }
                        >
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    tone="accent"
                                    size="sm"
                                    className={ BADGE }
                                >
                                    { details.media === 'movie' ? m.media_movie() : m.media_tv_show() }
                                </Badge>
                                { year ? (
                                    <Badge
                                        tone="neutral"
                                        size="sm"
                                        className={ BADGE }
                                    >
                                        { year }
                                    </Badge>
                                ) : null }
                                { details.adult ? (
                                    <Badge
                                        tone="adult"
                                        size="sm"
                                        className={ BADGE }
                                    >
                                        18+
                                    </Badge>
                                ) : null }
                            </div>
                            <div className="flex flex-col gap-3">
                                <h1
                                    className={
                                        cn([
                                            'font-display text-36 leading-[0.95] font-extrabold wrap-anywhere uppercase',
                                            'md:text-56 md:leading-[0.92]',
                                            'lg:text-72',
                                            'xl:text-88'
                                        ])
                                    }
                                >
                                    { details.title }
                                </h1>
                                { details.tagline ? (
                                    <p
                                        className={
                                            cn([
                                                'text-14 text-text/80 italic',
                                                'md:text-16'
                                            ])
                                        }
                                    >
                                        { details.tagline }
                                    </p>
                                ) : null }
                            </div>
                        </div>
                        <div
                            className={
                                cn([
                                    'col-span-2 flex flex-col gap-5',
                                    'md:col-span-1'
                                ])
                            }
                        >
                            <div
                                className={
                                    cn([
                                        'grid grid-cols-2 gap-2',
                                        'md:flex md:flex-wrap'
                                    ])
                                }
                            >
                                { score !== null ? (
                                    <StatTile
                                        // mobile — сітка з двох колонок: User score на весь ряд,
                                        // коли під ним пара плиток (TV), інакше поруч (дошки
                                        // MobileTV, MobileDetail).
                                        wide={ visibleStats > 0 && visibleStats % 2 === 0 }
                                        ring={
                                            <ScoreRing
                                                score={ details.score ?? 0 }
                                                label={ score }
                                            />
                                        }
                                        value={ m.label_user_score() }
                                        label={ m.count_votes({ count: details.voteCount }) }
                                    />
                                ) : null }
                                { stats.map(stat => (stat.value === null ? null : (
                                    <StatTile
                                        key={ stat.key }
                                        value={ stat.value }
                                        label={ stat.label }
                                    />
                                ))) }
                            </div>
                            { details.genres.length > 0 ? (
                                <ul className="flex flex-wrap gap-2">
                                    { details.genres.map(genre => (
                                        <li key={ genre }>
                                            <Badge
                                                tone="neutral"
                                                size="sm"
                                                className="md:h-6 md:text-14"
                                            >
                                                { genre }
                                            </Badge>
                                        </li>
                                    )) }
                                </ul>
                            ) : null }
                            <SocialLinks links={ details.socialLinks } />
                            <HeroCreators creators={ creators } />
                            { /* Кнопки на mobile — по половині ширини, від md — за вмістом. */ }
                            { hasTrailer || details.hasSimilar ? (
                                <div className="flex gap-3">
                                    { hasTrailer ? (
                                        <a
                                            href="#videos"
                                            className={
                                                cn([
                                                    buttonClasses(),
                                                    'flex-1',
                                                    'md:flex-none'
                                                ])
                                            }
                                            onClick={
                                                hydrated ? (event => {
                                                    if (isPlainClick(event)) {
                                                        event.preventDefault();
                                                        props.onWatchTrailer();
                                                    }
                                                }) : undefined
                                            }
                                        >
                                            { m.action_watch_trailer() }
                                        </a>
                                    ) : null }
                                    { details.hasSimilar ? (
                                        <ButtonLink
                                            to={ details.media === 'movie' ? '/movies/$id/similar' : '/tv-shows/$id/similar' }
                                            params={ { id: details.id } }
                                            variant="ghost"
                                            className={
                                                cn([
                                                    'flex-1',
                                                    'md:flex-none'
                                                ])
                                            }
                                        >
                                            { details.media === 'movie' ? m.action_similar_movies() : m.action_similar_tv() }
                                        </ButtonLink>
                                    ) : null }
                                </div>
                            ) : null }
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
