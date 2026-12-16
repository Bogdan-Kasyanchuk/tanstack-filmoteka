import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { parseId } from '@/lib/routeParams';
import { m } from '@/paraglide/messages';

// Заглушка «Similar TV shows» (page-movie-tv-details, D11). Наповнить зміна 8.
// `$id_` — невкладений роут, як і `movies/$id_.similar.tsx`.
export const Route = createFileRoute('/tv-shows/$id_/similar')({
    params: {
        parse: raw => ({ id: parseId(raw.id) }),
        stringify: params => ({ id: String(params.id) })
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();

    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [
                    { label: m.nav_tv_shows(), to: '/tv-shows' },
                    { label: `#${ params.id }`, to: '/tv-shows/$id', params: { id: params.id } },
                    { label: m.section_similar_tv() }
                ] }
                title={ m.section_similar_tv() }
            />
        </div>
    );
}
