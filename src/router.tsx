import { QueryClient } from '@tanstack/react-query';
import { createRouter, isNotFound } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';

import ErrorPage from '@/components/shell/ErrorPage';
import NotFoundPage from '@/components/shell/NotFoundPage';
import PendingPage from '@/components/shell/PendingPage';
import { localeRewrite } from '@/lib/localeRewrite';

import { routeTree } from './routeTree.gen';

// Функція, а не модульний синглтон: на сервері роутер створюється заново
// на кожен запит, щоб стан одного користувача не протік в інший.
//
// З тієї ж причини QueryClient створюється тут, а не на рівні модуля: кеш
// Query на сервері живе рівно один запит. Модульний клієнт ділив би дані
// між усіма користувачами функції, поки вона тепла (design.md, D9).
export function getRouter() {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: shouldRetry
            }
        }
    });

    const router = createRouter({
        routeTree,
        context: { queryClient },
        scrollRestoration: true,
        defaultPreload: 'intent',
        // Мовний префікс знімається й додається тут (i18n-routing, D2).
        rewrite: localeRewrite,
        // Сторінки станів для будь-якого роуту без коду в ньому
        // (app-shell-design-system, D5): `notFound()` з даних, збій і перехід,
        // довший за `defaultPendingMs` (1 с; мінімум показу — 500 мс).
        defaultNotFoundComponent: NotFoundPage,
        defaultErrorComponent: ErrorPage,
        defaultPendingComponent: PendingPage
    });

    // Кеш, наповнений у loader'ах на сервері, дегідратується в HTML і
    // гідратується на клієнті — useSuspenseQuery там не робить повторного запиту.
    setupRouterSsrQueryIntegration({ router, queryClient });

    return router;
}

// На сервері повтор лише затримує документ: fetchTmdb уже має таймаут, а
// TMDB або відповідає, або лежить. У браузері один повтор рятує від
// мережевого збою, але «не знайдено» повторювати безглуздо.
function shouldRetry(failureCount: number, error: unknown) {
    if (typeof window === 'undefined' || isNotFound(error)) {
        return false;
    }

    return failureCount < 1;
}

// Реєстрація типу роутера вмикає типобезпеку `Link to`, `params`,
// `search` по всьому проекту.
//
// `HistoryState` — дані запису історії браузера, що не лягають в адресу
// (page-season-episode-modal, D2). `episodeFromSeason`: модалку епізоду
// відкрила картка на сторінці сезону, тож попередній запис — та сама сторінка
// без модалки, і закриття — це `history.back()`. Без позначки (пряма адреса,
// перехід ззовні) закриття замінює адресу. Позначка переживає оновлення
// сторінки й Back/Forward, на відміну від стану React.
declare module '@tanstack/react-router' {
    interface Register {
        router: ReturnType<typeof getRouter>
    }

    interface HistoryState {
        episodeFromSeason?: boolean
    }
}
