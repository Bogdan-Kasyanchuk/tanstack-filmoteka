import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';
import type { SearchType } from '@/tmdb/search';

import { LoadFailure, RowsSkeleton } from './PopupState';
import SearchRows from './SearchRows';

const SIZE = 4;

type Props = {
    type: SearchType
};

// «Trending now» попапа до набору (spec «Trending in the popup»; D10). Запит —
// той самий, що на `/trending` і головній, тож запис кешу спільний.
export default function TrendingNow(props: Props) {
    const titleId = useId();
    // «All» пошуку — `multi`, трендів — `all`.
    const type = props.type === 'multi' ? 'all' : props.type;
    const { data, isError, refetch } = useQuery(trendingQueryOptions({ time: 'day', type, page: 1, locale: getLocale() }));

    const content = data ? <SearchRows cards={ data.results.slice(0, SIZE) } /> : <RowsSkeleton />;

    return (
        <section
            aria-labelledby={ titleId }
            className="flex flex-col gap-3"
        >
            <div className="flex items-center justify-between gap-3">
                <h3
                    id={ titleId }
                    className="text-20 font-bold text-white"
                >
                    { m.section_trending_now() }
                </h3>
                <Link
                    to="/trending"
                    search={ { type } }
                    className="rounded-8 text-14 font-bold text-lamp underline-offset-4 transition hover:text-white hover:underline"
                >
                    { m.action_see_all() }
                </Link>
            </div>
            { isError ? (
                <LoadFailure
                    onRetry={
                        () => {
                            void refetch();
                        }
                    }
                />
            ) : content }
        </section>
    );
}
