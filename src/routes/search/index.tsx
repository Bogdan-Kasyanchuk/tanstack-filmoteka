import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import SearchPrompt from '@/components/search/SearchPrompt';
import { activeQuery } from '@/components/search/searchQuery';
import SearchResults from '@/components/search/SearchResults';
import { SEARCH_TYPE_LABELS, type SearchState } from '@/components/search/searchTypes';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { listTitle } from '@/lib/listTitle';
import { seo } from '@/lib/seo';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { searchQueryOptions } from '@/tmdb/search';

// Результати пошуку (зміна search, D3). Search успадкований від каркаса
// `route.tsx`. Без запиту, що діє, `loader` у TMDB не ходить.

const results = (deps: SearchState) => searchQueryOptions({ ...deps, locale: getLocale() });

export const Route = createFileRoute('/search/')({
    loaderDeps: ({ search }) => ({ query: search.query, type: search.type, adult: search.adult, page: search.page }),
    loader: ({ context, deps }) => activeQuery(deps.query) ? context.queryClient.ensureQueryData(results(deps)) : null,
    head: ({ match }) => ({
        meta: seo({
            title: documentTitle(match.search),
            description: m.page_search_description()
        })
    }),
    component: RouteComponent
});

function documentTitle(search: SearchState) {
    if (!activeQuery(search.query)) {
        return m.nav_search();
    }

    return listTitle(
        m.section_search_results({ query: search.query }),
        search.type === 'multi' ? [] : [ SEARCH_TYPE_LABELS[ search.type ]() ],
        search.page
    );
}

function RouteComponent() {
    const deps = Route.useLoaderDeps();

    return (
        <div
            className={
                cn([
                    CONTAINER,
                    'mt-5',
                    'md:mt-10'
                ])
            }
        >
            { activeQuery(deps.query) ? <Results { ...deps } /> : <SearchPrompt /> }
        </div>
    );
}

// Окремий компонент, щоб хук даних не був умовним.
function Results(props: SearchState) {
    const { data } = useSuspenseQuery(results(props));

    return (
        <SearchResults
            query={ props.query }
            page={ props.page }
            data={ data }
        />
    );
}
