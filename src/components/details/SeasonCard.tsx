import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { NoImage, Star } from '@/components/icons';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatDate, formatNumber, formatScore } from '@/lib/format';
import { SEASON_POSTER_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import type { Season } from './orderSeasons';

type Props = {
    showId: number,
    season: Season
};

function Row(props: { label: string, children: ReactNode }) {
    return (
        <span
            className={
                cn([
                    'flex flex-wrap items-center gap-x-1 text-12 font-medium text-muted',
                    'md:text-14 md:font-normal'
                ])
            }
        >
            { /* Підпис не ламається: вузька картка переносить значення цілим. */ }
            <span className="shrink-0">{ props.label }</span>
            { ' ' }
            { props.children }
        </span>
    );
}

// Картка сезону (spec «Seasons»; page-movie-tv-details, D11; дошки TVShow /
// MobileTV): постер 95 (mobile 80) р12, назва 24 (20), рядки «Air date:»,
// «Episodes:», «Rating:» — сірий підпис, біле значення. Невідомий рядок не
// рендериться. Посилання на сторінку сезону поточною мовою.
export default function SeasonCard(props: Props) {
    const locale = getLocale();
    const date = formatDate(props.season.date, locale);
    const episodes = formatNumber(props.season.episodeCount, locale);
    const score = formatScore(props.season.score, locale);

    return (
        <Link
            to="/tv-shows/$id/season/$season"
            params={ { id: props.showId, season: props.season.seasonNumber } }
            className={
                cn([
                    'flex w-full items-center gap-3 rounded-12 border border-white/6 bg-surface p-3 text-text transition hover:border-white/14 hover:bg-raised focus-visible:outline-offset-4',
                    'md:gap-4 md:p-4'
                ])
            }
        >
            <span
                className={
                    cn([
                        'flex aspect-2/3 w-20 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-panel',
                        'md:w-23.75'
                    ])
                }
            >
                { props.season.posterPath ? (
                    <TmdbImage
                        kind="poster"
                        path={ props.season.posterPath }
                        alt=""
                        sizes={ SEASON_POSTER_SIZES }
                        className="size-full object-cover"
                    />
                ) : <NoImage className="text-dim" /> }
            </span>
            <span className="flex min-w-0 flex-col gap-2">
                <span
                    className={
                        cn([
                            'mb-1 text-20 font-bold wrap-anywhere',
                            'md:text-24'
                        ])
                    }
                >
                    { props.season.name }
                </span>
                { date ? (
                    <Row label={ m.field_air_date() }>
                        <b className="font-bold text-text">{ date }</b>
                    </Row>
                ) : null }
                { episodes ? (
                    <Row label={ m.field_episodes() }>
                        <b className="font-bold text-text">{ episodes }</b>
                    </Row>
                ) : null }
                { score ? (
                    <Row label={ m.field_rating() }>
                        <Star className="size-3.5 text-white" />
                        <b className="font-bold text-text">{ score }</b>
                    </Row>
                ) : null }
            </span>
        </Link>
    );
}
