import { createFileRoute, notFound, stripSearchParams } from '@tanstack/react-router';
import * as z from 'zod/mini';

import SimilarPage from '@/components/similar/SimilarPage';
import { similarQueries } from '@/components/similar/similarQueries';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { listTitle } from '@/lib/listTitle';
import { parseId } from '@/lib/routeParams';
import { seo } from '@/lib/seo';
import { m } from '@/paraglide/messages';
import { page } from '@/tmdb/input';

// `$id_` — невкладений роут (D3): деталі фільму ділить з `/movies/$id`
// кеш Query (той самий ключ у `similarQueries`), а не layout.
export const Route = createFileRoute('/movies/$id_/similar')({
    params: {
        parse: raw => ({ id: parseId(raw.id) }),
        stringify: params => ({ id: String(params.id) })
    },
    validateSearch: z.object({ page: z._default(page, 1) }),
    search: { middlewares: [ stripSearchParams({ page: 1 }) ] },
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ page: search.page }),
    loader: async ({ context, params, deps }) => {
        const queries = similarQueries('movie', params.id, deps.page);
        const [ details, similar ] = await Promise.all([
            context.queryClient.ensureQueryData(queries.details),
            context.queryClient.ensureQueryData(queries.similar)
        ]);

        if (!details.hasSimilar || similar.results.length === 0) {
            throw notFound();
        }

        return details;
    },
    head: ({ loaderData, match }) => {
        if (!loaderData) {
            return {};
        }

        const title = loaderData.title;

        return {
            meta: seo({
                title: listTitle(m.section_similar_movies(), [ title ], match.search.page),
                description: m.page_similar_movies_description({ title })
            })
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();
    const deps = Route.useLoaderDeps();

    return (
        <SimilarPage
            media="movie"
            id={ params.id }
            page={ deps.page }
        />
    );
}
