import { useSuspenseQuery } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useId, useRef, useState } from 'react';

import { ChevronLeft, ChevronRight, NoImage, Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import IconLink from '@/components/ui/IconLink';
import Modal from '@/components/ui/Modal';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatDate, formatRuntime, formatScore } from '@/lib/format';
import { EPISODE_DIALOG_STILL_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Season } from '@/tmdb/schemas/tv';

import { type EpisodeTabId, episodeTabs } from './episodeTabList';
import EpisodeTabs from './EpisodeTabs';
import { episodeCode, seasonQueries, seasonTitle } from './seasonQueries';
import { useEpisodeNavigation } from './useEpisodeNavigation';

type Props = {
    season: Season,
    // номер епізоду з адреси (`?episode`)
    episode: number
};

// Бейджі: 20/12 на mobile, 24/14 від md (журнал «модалка»).
const BADGE = 'md:h-6 md:text-14';

// Модалка епізоду (page-season-episode-modal, D4; spec «Episode modal
// navigation», «Episode modal content»; дошки EpisodeModal*, MobileEpisodeModal*).
//
// - Дані — з кешу, який наповнив `loader` (`?episode` у `loaderDeps`), тож
//   модалка відкривається вже з вмістом, і з сервера теж.
// - Шапка: «Previous» — лічильник «позиція / усього» — «Next». Позиція — місце
//   в `season.episodes`, а не номер. Стрілки — посилання з `stepOptions`
//   (replace, без JS — звичайний перехід); на краях — неактивна кнопка.
// - Крок замінює посилання-стрілку кнопкою на краю, і фокус, що був на ній,
//   випав би з модалки на `body` — ефект переводить його на протилежну стрілку.
// - Поки роутер вантажить сусідній епізод, тіло з `aria-busy`, а вміст —
//   поточний.
// - Верх: кадр, бейджі, «шоу · сезон», h2 — доступне ім'я модалки. Mobile —
//   [кадр 150 | рядок шоу + назва 24], бейджі окремим рядком; від md — [кадр
//   320 | бейджі → рядок → h2 48]. Колонка інфо на mobile — `contents`.
// - Таб — `useState` (не адреса): обраний лишається при кроці, якщо новий
//   епізод його має, інакше — перший наявний.
// - Закриття (Close, Esc, клік поза вікном) — `close()` хука (D2).
export default function EpisodeDialog(props: Props) {
    const season = props.season;
    const { data: episode } = useSuspenseQuery(seasonQueries(season.show.id, season.seasonNumber, props.episode).episode!);
    const navigation = useEpisodeNavigation();
    const locale = getLocale();
    const id = useId();
    const [ preferredTab, setPreferredTab ] = useState<EpisodeTabId>('overview');
    const busy = useRouterState({
        select: state => state.status === 'pending' && (state.location.search as { episode?: number }).episode !== props.episode
    });

    const index = season.episodes.findIndex(item => item.number === props.episode);
    const previous = index > 0 ? season.episodes[ index - 1 ] : undefined;
    const next = index >= 0 ? season.episodes[ index + 1 ] : undefined;
    const tabs = episodeTabs(episode);
    const selectedTab = tabs.some(tab => tab.id === preferredTab) ? preferredTab : tabs[ 0 ]?.id;

    const titleId = `${ id }-title`;
    const previousId = `${ id }-previous`;
    const nextId = `${ id }-next`;

    // Перший рендер пропускаємо: фокус при відкритті ставить `showModal()`.
    const shownEpisode = useRef(props.episode);

    useEffect(() => {
        if (shownEpisode.current === props.episode) {
            return;
        }

        shownEpisode.current = props.episode;

        if (document.activeElement === document.body) {
            document.getElementById(next ? nextId : previousId)?.focus();
        }
    }, [ props.episode, next, nextId, previousId ]);

    const score = formatScore(episode.score, locale);
    const date = formatDate(episode.date, locale);
    const runtime = formatRuntime(episode.runtime, locale);

    const controls = (
        <>
            { previous ? (
                <IconLink
                    { ...navigation.stepOptions(previous.number) }
                    id={ previousId }
                    label={ m.a11y_previous_episode() }
                    shape="round"
                >
                    <ChevronLeft />
                </IconLink>
            ) : (
                <IconButton
                    id={ previousId }
                    label={ m.a11y_previous_episode() }
                    shape="round"
                    disabled
                >
                    <ChevronLeft />
                </IconButton>
            ) }
            { index >= 0 ? (
                <span className="w-[7ch] shrink-0 text-center text-12 font-bold whitespace-nowrap tabular-nums">
                    <span className="text-white">{ index + 1 }</span>
                    { ' ' }
                    <span className="text-dim">{ `/ ${ season.episodes.length }` }</span>
                </span>
            ) : null }
            { next ? (
                <IconLink
                    { ...navigation.stepOptions(next.number) }
                    id={ nextId }
                    label={ m.a11y_next_episode() }
                    shape="round"
                >
                    <ChevronRight />
                </IconLink>
            ) : (
                <IconButton
                    id={ nextId }
                    label={ m.a11y_next_episode() }
                    shape="round"
                    disabled
                >
                    <ChevronRight />
                </IconButton>
            ) }
        </>
    );

    return (
        <Modal
            size="tall"
            labelledBy={ titleId }
            controls={ controls }
            busy={ busy }
            open
            onClose={ () => {
                navigation.close();
            } }
        >
            <div
                className={
                    cn([
                        'grid shrink-0 grid-cols-[150px_minmax(0,1fr)] items-center gap-3',
                        'md:grid-cols-[320px_minmax(0,1fr)] md:gap-5'
                    ])
                }
            >
                <span className="col-start-1 row-start-1 flex aspect-video items-center justify-center overflow-hidden rounded-12 bg-panel">
                    { episode.stillPath ? (
                        <TmdbImage
                            kind="still"
                            path={ episode.stillPath }
                            alt=""
                            sizes={ EPISODE_DIALOG_STILL_SIZES }
                            className="size-full object-cover"
                            eager
                        />
                    ) : <NoImage className="text-dim" /> }
                </span>
                <div
                    className={
                        cn([
                            'contents',
                            'md:flex md:flex-col md:gap-3'
                        ])
                    }
                >
                    <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-2">
                        <Badge
                            tone="accent"
                            size="sm"
                            className={ BADGE }
                        >
                            { episodeCode(episode.number) }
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
                        { runtime ? (
                            <Badge
                                tone="neutral"
                                size="sm"
                                className={ BADGE }
                            >
                                { runtime }
                            </Badge>
                        ) : null }
                        { episode.voteCount > 0 ? (
                            <Badge
                                tone="neutral"
                                size="sm"
                                className={ BADGE }
                            >
                                { m.count_votes({ count: episode.voteCount }) }
                            </Badge>
                        ) : null }
                    </div>
                    <div
                        className={
                            cn([
                                'col-start-2 row-start-1 flex min-w-0 flex-col gap-1',
                                'md:gap-3'
                            ])
                        }
                    >
                        <span
                            className={
                                cn([
                                    'text-12 font-medium text-muted',
                                    'md:text-14'
                                ])
                            }
                        >
                            { `${ season.show.title } · ${ seasonTitle(season) }` }
                        </span>
                        <h2
                            id={ titleId }
                            className={
                                cn([
                                    'text-24 leading-tight font-bold wrap-anywhere',
                                    'md:font-display md:text-48 md:leading-[1.05] md:font-extrabold'
                                ])
                            }
                        >
                            { episode.name }
                        </h2>
                    </div>
                </div>
            </div>
            { selectedTab ? (
                <EpisodeTabs
                    episode={ episode }
                    tabs={ tabs }
                    selected={ selectedTab }
                    onSelect={ setPreferredTab }
                />
            ) : null }
        </Modal>
    );
}
