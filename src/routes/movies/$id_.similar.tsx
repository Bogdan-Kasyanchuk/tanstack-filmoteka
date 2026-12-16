import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { parseId } from '@/lib/routeParams';
import { m } from '@/paraglide/messages';

// Заглушка «Similar movies» (page-movie-tv-details, D11): кнопці Similar у hero
// треба куди вести. Наповнить зміна 8 (`page-similar`).
//
// `$id_` — невкладений роут: сторінка деталей не рендерить `<Outlet />`, а її
// `loader` тут не біжить. Чи лишити так — вирішить зміна 8.
export const Route = createFileRoute('/movies/$id_/similar')({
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
                    { label: m.nav_movies(), to: '/movies' },
                    { label: `#${ params.id }`, to: '/movies/$id', params: { id: params.id } },
                    { label: m.section_similar_movies() }
                ] }
                title={ m.section_similar_movies() }
            />
        </div>
    );
}
