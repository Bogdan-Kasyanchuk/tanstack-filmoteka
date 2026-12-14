import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { m } from '@/paraglide/messages';

// Заглушка сторінки фільму (app-shell-design-system, D2): крихти з `#id`, щоб
// картки мали куди вести, а пункт розділу в меню був поточним і тут.
//
// Наповнює зміна 7. Тут навмисно немає `loader`, `params.parse` і
// `head`: це 👤-матеріал тієї зміни — роут дописується поверх заглушки.
export const Route = createFileRoute('/movies/$id')({
    component: RouteComponent
});

function RouteComponent() {
    const params = Route.useParams();

    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: m.nav_movies(), to: '/movies' }, { label: `#${ params.id }` } ] }
                title={ `#${ params.id }` }
            />
        </div>
    );
}
