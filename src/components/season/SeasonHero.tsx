import HeroPoster from '@/components/details/HeroPoster';
import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { CONTAINER } from '@/components/ui/classes';
import ExpandableText from '@/components/ui/ExpandableText';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatDate, formatScore } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Season } from '@/tmdb/schemas/tv';

import { seasonLabel, seasonTitle } from './seasonQueries';

type Props = {
    season: Season
};

// Бейджі hero: 20/12 на mobile, 24/14 від md (журнал «Бейджі»).
const BADGE = 'md:h-6 md:text-14';

// Hero сезону (spec «Season hero»; page-season-episode-modal, D10; дошки
// Season / MobileSeason; журнал «Season hero = TV hero»).
//
// - Ті самі цеглини, що в `DetailsHero`: бекдроп шоу під `hero-shade`
//   (декор, `alt=""`), крихти, `HeroPoster` з нахилом. Статистики, творців і
//   кнопок немає — тому свій компонент, а не пропси `DetailsHero`.
// - Одна розмітка. Mobile — сітка [постер 136 | бейджі + h1], опис —
//   окремим рядком на всю ширину під нею, 5 рядків. Від md — колонка інфо
//   поруч з постером (низ — по низу постера), опис у ній, до 9 рядків.
//   Колонка на mobile — `contents`, її частини стають клітинками сітки.
// - Бейджі: номер сезону («SEASON 1» / «SPECIALS») — акцент; ★ рейтинг, дата,
//   кількість епізодів — нейтральні. Невідоме не дає порожніх бейджів.
export default function SeasonHero(props: Props) {
    const season = props.season;
    const locale = getLocale();
    const title = seasonTitle(season);
    const score = formatScore(season.score, locale);
    const date = formatDate(season.date, locale);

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
                    path={ season.show.backdropPath }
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
                        { label: m.nav_tv_shows(), to: '/tv-shows' },
                        { label: season.show.title, to: '/tv-shows/$id', params: { id: season.show.id } },
                        { label: title }
                    ] }
                    overImage
                />
                <div
                    className={
                        cn([
                            'mt-5 grid grid-cols-[136px_minmax(0,1fr)] gap-5',
                            'md:flex md:items-end md:gap-10'
                        ])
                    }
                >
                    <HeroPoster
                        posterPath={ season.posterPath }
                        title={ title }
                    />
                    <div
                        className={
                            cn([
                                'contents',
                                'md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-5'
                            ])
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
                                    className={ cn('uppercase', BADGE) }
                                >
                                    { seasonLabel(season.seasonNumber) }
                                </Badge>
                                { score ? (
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
                                ) : null }
                                { date ? (
                                    <Badge
                                        tone="neutral"
                                        size="sm"
                                        className={ BADGE }
                                    >
                                        { date }
                                    </Badge>
                                ) : null }
                                { season.episodes.length > 0 ? (
                                    <Badge
                                        tone="neutral"
                                        size="sm"
                                        className={ BADGE }
                                    >
                                        { m.count_episodes({ count: season.episodes.length }) }
                                    </Badge>
                                ) : null }
                            </div>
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
                                { `${ season.show.title }: ${ title }` }
                            </h1>
                        </div>
                        { season.overview ? (
                            <div
                                className={
                                    cn([
                                        'col-span-2 max-w-180',
                                        'md:col-span-1'
                                    ])
                                }
                            >
                                <ExpandableText
                                    lines={ 5 }
                                    mdLines={ 9 }
                                    className={
                                        cn([
                                            'text-14 leading-[1.6] text-text/80',
                                            'md:text-16'
                                        ])
                                    }
                                >
                                    { season.overview }
                                </ExpandableText>
                            </div>
                        ) : null }
                    </div>
                </div>
            </div>
        </section>
    );
}
