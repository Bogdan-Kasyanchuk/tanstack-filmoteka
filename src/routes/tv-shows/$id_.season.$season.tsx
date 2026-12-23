import { createFileRoute } from '@tanstack/react-router';
import * as z from 'zod/mini';

import SeasonPage from '@/components/season/SeasonPage';
import { seasonQueries, seasonTitle } from '@/components/season/seasonQueries';
import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { parseId, parseSeason } from '@/lib/routeParams';
import { seo } from '@/lib/seo';
import { tmdbPreloadLink } from '@/lib/tmdbImage';
import { m } from '@/paraglide/messages';

// Сторінка сезону (page-season-episode-modal, D1, D11; spec season-page).
//
// - `$id_` — невкладений роут: деталі серіалу не рендерять `<Outlet />`.
// - `?episode=<n>` — стан модалки епізоду, а не фільтр: необов'язковий, без
//   значення за замовчуванням. Невалідний → 404 (`onError`), епізоду немає в
//   сезоні → 404 від самого запиту епізоду.
// - `loader` вантажить сезон і, якщо `episode` є в адресі, епізод — разом.
//   При кроці між епізодами сезон береться з кешу, новий запит — лише епізод.
export const Route = createFileRoute('/tv-shows/$id_/season/$season')({
    params: {
        parse: raw => ({ id: parseId(raw.id), season: parseSeason(raw.season) }),
        stringify: params => ({ id: String(params.id), season: String(params.season) })
    },
    validateSearch: z.object({ episode: z.optional(z.int().check(z.positive())) }),
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ episode: search.episode }),
    loader: async ({ context, params, deps }) => {
        const queries = seasonQueries(params.id, params.season, deps.episode);
        const [ season, episode ] = await Promise.all([
            context.queryClient.ensureQueryData(queries.season),
            queries.episode ? context.queryClient.ensureQueryData(queries.episode) : null
        ]);

        return { season, episode };
    },
    head: ({ loaderData, params }) => {
        if (!loaderData) {
            return {};
        }

        const season = loaderData.season;
        const seasonHeading = `${ season.show.title }: ${ seasonTitle(season) }`;

        return {
            meta: seo({
                // `head` перераховується після кожного `loader`, тож `<title>` іде
                // за модалкою: відкриття, крок, закриття.
                title: loaderData.episode ? `${ loaderData.episode.name } — ${ seasonHeading }` : seasonHeading,
                description: m.page_season_description({ season: params.season, title: season.show.title })
            }),
            links: season.posterPath
                ? [ tmdbPreloadLink({ kind: 'poster', path: season.posterPath, sizes: HERO_POSTER_SIZES }) ]
                : []
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();
    const deps = Route.useLoaderDeps();

    return (
        <SeasonPage
            id={ params.id }
            season={ params.season }
            episode={ deps.episode }
        />
    );
}
