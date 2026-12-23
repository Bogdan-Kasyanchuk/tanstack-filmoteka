import { Link } from '@tanstack/react-router';

import { NoImage, Star } from '@/components/icons';
import ImageBadge from '@/components/ui/ImageBadge';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatDate, formatRuntime, formatScore } from '@/lib/format';
import { EPISODE_CARD_SIZES } from '@/lib/imageSizes';
import { episodeTypeLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { EpisodeCard as EpisodeCardData } from '@/tmdb/schemas/tv';

import { episodeCode } from './seasonQueries';
import { useEpisodeNavigation } from './useEpisodeNavigation';

type Props = {
    episode: EpisodeCardData,
    // Перший ряд сітки над згином.
    priority?: boolean
};

// Картка епізоду (page-season-episode-modal, D10; spec «Episodes grid»; дошки
// Season / MobileSeason, `.epcard`): кадр 16:9 на всю картку, затемнення
// знизу, бейджі по кутах, внизу «дата · тип» і назва. Уся картка — посилання,
// що відкриває модалку свого епізоду (`openOptions`, D2).
//
// Порядок у DOM — назва → «дата · тип» → бейджі: доступне ім'я починається з
// назви, а все лежить абсолютно, тож на вигляд порядок не впливає. Пробіли між
// частинами — окремими вузлами, щоб слова в імені не злиплися.
//
// Затемнення — у блока тексту, а не в картки (polish-a11y-perf, D2): дворядкова
// назва росте вгору разом зі своїм фоном. Під верхнім рядком воно ще щонайменше
// 0.75 — текст читається й на білому кадрі. `pt-10` — місце, де воно сходить на
// нівець; початок затухання — на 51px нижче за верх блока.
//
// Поточна (відкрита в модалці) — `data-current`: рамка й бейдж номера акцентом.
// Рамка й hover-рамка — `::after` поверх кадру: тінь самого посилання кадр би
// закрив.
export default function EpisodeCard(props: Props) {
    const navigation = useEpisodeNavigation();
    const locale = getLocale();
    const current = navigation.episode === props.episode.number;
    const score = formatScore(props.episode.score, locale);
    const runtime = formatRuntime(props.episode.runtime, locale);
    const meta = [
        formatDate(props.episode.date, locale),
        props.episode.episodeType ? episodeTypeLabel(props.episode.episodeType, locale) : null
    ].filter(Boolean).join(' · ');

    return (
        <Link
            { ...navigation.openOptions(props.episode.number) }
            data-current={ current || undefined }
            className="group relative block aspect-video overflow-hidden rounded-12 bg-panel text-text after:pointer-events-none after:absolute after:inset-0 after:rounded-12 after:ring-1 after:ring-white/6 after:transition after:ring-inset hover:text-white hover:after:ring-2 hover:after:ring-lamp focus-visible:outline-offset-4 data-current:after:ring-lamp"
        >
            { props.episode.stillPath ? (
                <TmdbImage
                    kind="still"
                    path={ props.episode.stillPath }
                    alt=""
                    sizes={ EPISODE_CARD_SIZES }
                    priority={ props.priority }
                    className="absolute inset-0 size-full object-cover object-[center_30%] transition group-hover:scale-104"
                />
            ) : (
                <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                >
                    <NoImage className="text-dim" />
                </span>
            ) }
            <span
                className={
                    cn([
                        'absolute inset-x-0 bottom-0 flex flex-col-reverse gap-1 soft-shade px-3 pt-10 pb-3 [--shade-color:--alpha(var(--color-bg)/90%)] [--shade-start:calc(100%-51px)]',
                        'md:px-5 md:pb-5'
                    ])
                }
            >
                <span
                    className={
                        cn([
                            'line-clamp-2 text-12 leading-[1.3] font-bold wrap-anywhere',
                            'md:text-16'
                        ])
                    }
                >
                    { props.episode.name }
                </span>
                { meta ? (
                    <>
                        { ' ' }
                        <span className="truncate text-12 font-medium text-text/85">{ meta }</span>
                    </>
                ) : null }
            </span>
            { ' ' }
            <span
                className={
                    cn([
                        'absolute top-1 left-1 flex gap-1',
                        'md:top-2 md:left-2 md:gap-2'
                    ])
                }
            >
                <ImageBadge tone={ current ? 'accent' : 'dark' }>{ episodeCode(props.episode.number) }</ImageBadge>
                { score ? (
                    <>
                        { ' ' }
                        <ImageBadge tone="dark">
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
                    </>
                ) : null }
            </span>
            { runtime ? (
                <>
                    { ' ' }
                    <ImageBadge
                        tone="dark"
                        className={
                            cn([
                                'absolute top-1 right-1',
                                'md:top-2 md:right-2'
                            ])
                        }
                    >
                        { runtime }
                    </ImageBadge>
                </>
            ) : null }
        </Link>
    );
}
