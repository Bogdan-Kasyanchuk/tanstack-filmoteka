import { createFileRoute } from '@tanstack/react-router';

import PersonPage from '@/components/person/PersonPage';
import { personQueries } from '@/components/person/personQueries';
import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { parseId } from '@/lib/routeParams';
import { seo } from '@/lib/seo';
import { tmdbPreloadLink } from '@/lib/tmdbImage';
import { m } from '@/paraglide/messages';

export const Route = createFileRoute('/people/$id')({
    params: {
        parse: raw => ({ id: parseId(raw.id) }),
        stringify: params => ({ id: String(params.id) })
    },
    // Обидва запити разом (page-person, D1) і обидва — `ensureQueryData`: без
    // людини сторінки немає, а тренди задають CDN-клас документа, тож він не
    // має залежати від того, чи вони вдалися.
    loader: async ({ context, params }) => {
        const queries = personQueries(params.id);
        const [ person ] = await Promise.all([
            context.queryClient.ensureQueryData(queries.person),
            context.queryClient.ensureQueryData(queries.trending)
        ]);

        return person;
    },
    head: ({ loaderData }) => {
        if (!loaderData) {
            return {};
        }

        return {
            meta: seo({ title: loaderData.name, description: m.page_person_description({ title: loaderData.name }) }),
            links: loaderData.profilePath
                ? [ tmdbPreloadLink({ kind: 'profile', path: loaderData.profilePath, sizes: HERO_POSTER_SIZES }) ]
                : []
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();

    // `key`: перехід між людьми не розмонтовує компонент роуту, і без нього
    // позиція кільця й розгорнуті відділи дісталися б наступній людині.
    return (
        <PersonPage
            key={ params.id }
            id={ params.id }
        />
    );
}
