import { createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen';

// Функція, а не модульний синглтон: на сервері роутер створюється заново
// на кожен запит, щоб стан одного користувача не протік в інший.
export function getRouter() {
    return createRouter({
        routeTree,
        scrollRestoration: true,
        defaultPreload: 'intent'
    });
}

// Реєстрація типу роутера вмикає типобезпеку `Link to`, `params`,
// `search` по всьому проекту.
declare module '@tanstack/react-router' {
    interface Register {
        router: ReturnType<typeof getRouter>
    }
}
