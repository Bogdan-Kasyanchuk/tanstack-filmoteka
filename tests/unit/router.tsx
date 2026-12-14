import {
    Outlet,
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';

import { localeRewrite } from '@/lib/localeRewrite';
import { deLocalizeHref } from '@/paraglide/runtime';

// Рендер компонента «на сторінці» з адресою `url` (i18n-routing, D9) — для
// компонентів, яким потрібні роутер і мова: `useLocation()`, `<Link>`, `getLocale()`.
//
// - `window.history.replaceState` — стратегія `url` Paraglide в jsdom читає
//   мову з `window.location`, як у браузері;
// - роутер — у пам'яті, з внутрішньою адресою (без префікса) і тим самим
//   `rewrite`, що й застосунок, тож `<Link>` дістає префікс мови.
//
//   await renderAtUrl(<LocaleSwitcher />, '/uk?page=2');
export async function renderAtUrl(ui: ReactNode, url: string) {
    window.history.replaceState(null, '', url);

    const rootRoute = createRootRoute({
        component: () => (
            <>
                { ui }
                <Outlet />
            </>
        )
    });

    // Будь-який шлях — сторінка: компонент під тестом живе в корені.
    const routeTree = rootRoute.addChildren([
        createRoute({ getParentRoute: () => rootRoute, path: '/' }),
        createRoute({ getParentRoute: () => rootRoute, path: '$' })
    ]);

    const router = createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: [ deLocalizeHref(url) ] }),
        rewrite: localeRewrite
    });

    await router.load();

    return render(<RouterProvider router={ router } />);
}
