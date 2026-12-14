import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { m } from '@/paraglide/messages';

// Заглушка сторінки серіалу (app-shell-design-system, D2): крихти з `#id`, щоб
// картки мали куди вести, а пункт розділу в меню був поточним і тут.
//
// Наповнює зміна 7. Тут навмисно немає `loader`, `params.parse` і
// `head`: це 👤-матеріал тієї зміни — роут дописується поверх заглушки.
export const Route = createFileRoute('/tv-shows/$id')({
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();

    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: m.nav_tv_shows(), to: '/tv-shows' }, { label: `#${ params.id }` } ] }
                title={ `#${ params.id }` }
            />
        </div>
    );
}
