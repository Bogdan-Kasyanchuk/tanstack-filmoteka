import { Outlet, createFileRoute, stripSearchParams, useChildMatches } from '@tanstack/react-router';
import * as z from 'zod/mini';

import SearchControls from '@/components/search/SearchControls';
import { toText } from '@/components/search/searchQuery';
import SearchStatus from '@/components/search/SearchStatus';
import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { m } from '@/paraglide/messages';
import { page } from '@/tmdb/input';
import { SEARCH_TYPES } from '@/tmdb/search';

// Каркас сторінки пошуку (зміна search, D1, D2): адреса, заголовок, поле й
// фільтри. Результати й дані — дочірній роут `index.tsx` в `<Outlet />`: коли
// його `loader` чекає довше секунди, `PendingPage` стає лише на місце
// результатів, а поле з фокусом і набраним текстом лишається змонтованим.

// Короткий запит — не помилка адреси: сторінка покаже стан без запиту.
const searchSearch = z.object({
    query: z._default(z.pipe(z.transform(toText), z.string().check(z.trim())), ''),
    type: z._default(z.enum(SEARCH_TYPES), 'multi'),
    adult: z._default(z.boolean(), false),
    page: z._default(page, 1)
});

export const Route = createFileRoute('/search')({
    validateSearch: searchSearch,
    search: {
        middlewares: [
            stripSearchParams({ query: '', type: 'multi', adult: false, page: 1 })
        ]
    },
    onError: notFoundOnInvalidSearch,
    component: RouteComponent
});

function RouteComponent() {
    const search = Route.useSearch();
    const failed = useChildMatches({ select: matches => matches[ 0 ]?.status === 'error' });
    // Скільки карток показано; `null` — результатів немає (без запиту, ще вантажиться).
    const shown = useChildMatches({
        select: matches => {
            const results = matches[ 0 ];

            return results?.routeId === '/search/' && results.status === 'success' ? results.loaderData?.results.length ?? null : null;
        }
    });

    // Помилка даних — уся сторінка, а не її низ: `ErrorPage` має свій h1.
    if (failed) {
        return <Outlet />;
    }

    return (
        <>
            <div className={ CONTAINER }>
                <PageHeading
                    crumbs={ [ { label: m.nav_search() } ] }
                    title={ m.nav_search() }
                />
                <SearchControls
                    query={ search.query }
                    type={ search.type }
                    adult={ search.adult }
                />
                <SearchStatus
                    search={ shown === null ? null : search }
                    empty={ shown === 0 }
                />
            </div>
            <Outlet />
        </>
    );
}
