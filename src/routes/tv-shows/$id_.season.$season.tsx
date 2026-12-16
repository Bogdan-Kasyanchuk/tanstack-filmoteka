import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { parseId, parseSeason } from '@/lib/routeParams';
import { m } from '@/paraglide/messages';

// Заглушка сторінки сезону (page-movie-tv-details, D11): картки сезонів мають
// куди вести. Наповнить зміна 9 (`page-season`). Сезон 0 — «Specials».
// `$id_` — невкладений роут: деталі серіалу не рендерять `<Outlet />`.
export const Route = createFileRoute('/tv-shows/$id_/season/$season')({
    params: {
        parse: raw => ({ id: parseId(raw.id), season: parseSeason(raw.season) }),
        stringify: params => ({ id: String(params.id), season: String(params.season) })
    },
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();
    const title = m.label_season_number({ season: params.season });

    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [
                    { label: m.nav_tv_shows(), to: '/tv-shows' },
                    { label: `#${ params.id }`, to: '/tv-shows/$id', params: { id: params.id } },
                    { label: title }
                ] }
                title={ title }
            />
        </div>
    );
}
