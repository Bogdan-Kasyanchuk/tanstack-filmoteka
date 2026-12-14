import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { m } from '@/paraglide/messages';

// Заглушка розділу (app-shell-design-system, D2): лише заголовок, щоб меню,
// таб-бар і картки мали типобезпечний `<Link to="/tv-shows">`.
//
// Наповнює зміна 5. Тут навмисно немає `loader`, `validateSearch` і
// `head`: це 👤-матеріал тієї зміни — роут дописується поверх заглушки.
export const Route = createFileRoute('/tv-shows/')({
    component: RouteComponent
});

function RouteComponent() {
    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: m.nav_tv_shows() } ] }
                title={ m.nav_tv_shows() }
                description={ m.page_tv_shows_description() }
            />
        </div>
    );
}
