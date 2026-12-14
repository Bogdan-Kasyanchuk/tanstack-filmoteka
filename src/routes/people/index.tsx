import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { m } from '@/paraglide/messages';

// Заглушка розділу (app-shell-design-system, D2): лише заголовок, щоб меню,
// таб-бар і картки мали типобезпечний `<Link to="/people">`.
//
// Наповнює зміна 5. Тут навмисно немає `loader`, `validateSearch` і
// `head`: це 👤-матеріал тієї зміни — роут дописується поверх заглушки.
export const Route = createFileRoute('/people/')({
    component: RouteComponent
});

function RouteComponent() {
    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: m.nav_people() } ] }
                title={ m.nav_people() }
                description={ m.page_people_description() }
            />
        </div>
    );
}
