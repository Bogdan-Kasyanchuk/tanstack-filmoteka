import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import { NoImage } from '@/components/icons';
import TmdbImage from '@/components/ui/TmdbImage';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';
import type { Card } from '@/tmdb/schemas/cards';

import { CARD_ROUTES } from './searchTypes';

const SIZE = 4;

// «Trending instead» під «No results for …» (spec «Popup without results or with a
// failure»; D10; дошки SearchPopoverNoResults, `.sug`). Запит — той самий, що в
// `TrendingNow`, тож зазвичай усе вже в кеші. Це підказка: без даних ряду немає.
export default function TrendingInstead() {
    const titleId = useId();
    const { data } = useQuery(trendingQueryOptions({ time: 'day', type: 'all', page: 1, locale: getLocale() }));

    if (!data || data.results.length === 0) {
        return null;
    }

    return (
        <section
            aria-labelledby={ titleId }
            className="flex flex-col gap-3"
        >
            <h3
                id={ titleId }
                className="text-20 font-bold text-white"
            >
                { m.section_trending_instead() }
            </h3>
            <ul className="flex flex-wrap gap-2">
                { data.results.slice(0, SIZE).map(card => (
                    <li
                        key={ card.key }
                        className="max-w-full min-w-0"
                    >
                        <Suggestion card={ card } />
                    </li>
                )) }
            </ul>
        </section>
    );
}

type SuggestionProps = {
    card: Card
};

// Обводка фокуса — всередину: попап прокручується, і край списку її обрізав би.
function Suggestion(props: SuggestionProps) {
    const { card } = props;
    const person = card.media === 'person';
    const path = person ? card.profilePath : card.posterPath;

    return (
        <Link
            to={ CARD_ROUTES[ card.media ] }
            params={ { id: card.id } }
            className="flex h-10 max-w-full items-center gap-2 rounded-full border border-white/8 bg-white/6 pr-4 pl-1 text-14 font-bold text-text transition hover:bg-white/12 hover:text-white focus-visible:-outline-offset-2"
        >
            <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-raised">
                { path ? (
                    <TmdbImage
                        kind={ person ? 'profile' : 'poster' }
                        path={ path }
                        alt=""
                        sizes="28px"
                        className="size-full object-cover"
                    />
                ) : (
                    <NoImage
                        size={ 14 }
                        className="text-dim"
                    />
                ) }
            </span>
            <span className="truncate">{ person ? card.name : card.title }</span>
        </Link>
    );
}
