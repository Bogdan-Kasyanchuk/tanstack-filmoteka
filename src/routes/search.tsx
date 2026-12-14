import { createFileRoute } from '@tanstack/react-router';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import { m } from '@/paraglide/messages';

// Заглушка пошуку (app-shell-design-system, D2): на неї веде кнопка пошуку
// в хедері (і без JS лишиться її fallback'ом).
//
// Наповнює зміна 11. Тут навмисно немає `loader`, `validateSearch` і
// `head`: роут дописується поверх заглушки.
export const Route = createFileRoute('/search')({
    component: RouteComponent
});

function RouteComponent() {
    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: m.nav_search() } ] }
                title={ m.nav_search() }
                description={ m.page_search_description() }
            />
        </div>
    );
}
