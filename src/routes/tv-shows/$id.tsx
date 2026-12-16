import { createFileRoute } from '@tanstack/react-router';

import { detailsQueries } from '@/components/details/detailsQueries';
import MediaDetailsPage from '@/components/details/MediaDetailsPage';
import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { parseId } from '@/lib/routeParams';
import { seo } from '@/lib/seo';
import { tmdbPreloadLink } from '@/lib/tmdbImage';
import { m } from '@/paraglide/messages';

// Сторінка серіалу (page-movie-tv-details, D1) — дзеркало `/movies/$id`.
export const Route = createFileRoute('/tv-shows/$id')({
    params: {
        parse: raw => ({ id: parseId(raw.id) }),
        stringify: params => ({ id: String(params.id) })
    },
    // Три запити разом (D2): без деталей сторінки немає — `ensureQueryData`
    // кидає; тренди задають CDN-кеш документа; відгуки — `prefetchInfiniteQuery`,
    // що не кидає: їхня помилка лишається в кеші, і сторінка просто без Reviews.
    loader: async ({ context, params }) => {
        const queries = detailsQueries('tv', params.id);
        const [ details ] = await Promise.all([
            context.queryClient.ensureQueryData(queries.details),
            context.queryClient.ensureQueryData(queries.trending),
            context.queryClient.prefetchInfiniteQuery(queries.reviews)
        ]);

        return details;
    },
    head: ({ loaderData }) => {
        if (!loaderData) {
            return {};
        }

        return {
            meta: seo({ title: loaderData.title, description: m.page_tv_show_description({ title: loaderData.title }) }),
            links: loaderData.posterPath
                ? [ tmdbPreloadLink({ kind: 'poster', path: loaderData.posterPath, sizes: HERO_POSTER_SIZES }) ]
                : []
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();

    return (
        <MediaDetailsPage
            media="tv"
            id={ params.id }
        />
    );
}
