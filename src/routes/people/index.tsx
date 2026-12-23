import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import * as z from 'zod/mini';

import CardGrid from '@/components/cards/CardGrid';
import { FIRST_ROW } from '@/components/cards/grid';
import PersonCard from '@/components/cards/PersonCard';
import ListLayout from '@/components/lists/ListLayout';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { listTitle } from '@/lib/listTitle';
import { seo } from '@/lib/seo';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { page } from '@/tmdb/input';
import { peopleListQueryOptions } from '@/tmdb/lists';

// Сторінка People (page-lists): патерн роуту Movies (D2–D5) без фільтрів —
// у search лише `page`. Невідомі ключі (`?type=popular`) схема викидає.

const peopleSearch = z.object({
    page: z._default(page, 1)
});

const people = (deps: { page: number }) => peopleListQueryOptions({ ...deps, locale: getLocale() });

export const Route = createFileRoute('/people/')({
    validateSearch: peopleSearch,
    search: { middlewares: [ stripSearchParams({ page: 1 }) ] },
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ page: search.page }),
    loader: ({ context, deps }) => context.queryClient.ensureQueryData(people(deps)),
    head: ({ match }) => ({
        meta: seo({
            title: listTitle(m.nav_people(), [], match.search.page),
            description: m.page_people_description()
        })
    }),
    component: RouteComponent
});

function RouteComponent() {
    const deps = Route.useLoaderDeps();
    const { data } = useSuspenseQuery(people(deps));

    return (
        <ListLayout
            section={ m.nav_people() }
            description={ m.page_people_description() }
            page={ deps.page }
            totalPages={ data.totalPages }
        >
            <CardGrid
                items={ data.results }
                render={ (person, index) => (
                    <PersonCard
                        card={ person }
                        sizes={ CARD_GRID_SIZES }
                        priority={ index < FIRST_ROW }
                    />
                ) }
                testId="people-list"
            />
        </ListLayout>
    );
}
