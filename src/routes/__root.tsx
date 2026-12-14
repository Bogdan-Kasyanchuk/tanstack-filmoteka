import type { QueryClient } from '@tanstack/react-query';
import { HeadContent, Scripts, createRootRouteWithContext, defaultStringifySearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { getAppUrl } from '@/lib/appUrl';
import { seo } from '@/lib/seo';
import { getLocale, localizeHref } from '@/paraglide/runtime';
import appCss from '@/styles/app.css?url';

// Контекст роутера — QueryClient поточного запиту (src/router.tsx): loader'и
// беруть його як `context.queryClient` для `ensureQueryData`.
type RouterContext = {
    queryClient: QueryClient
};

export const Route = createRootRouteWithContext<RouterContext>()({
    loader: () => getAppUrl(),
    staleTime: Infinity,
    head: ({ loaderData, matches }) => ({
        meta: [
            {
                charSet: 'utf-8'
            },
            {
                name: 'viewport',
                content: 'width=device-width, initial-scale=1'
            },
            {
                name: 'robots',
                content: 'noindex, nofollow'
            },
            ...seo({ appUrl: loaderData, url: publicPath(matches.at(-1)), locale: getLocale() })
        ],
        links: [
            {
                rel: 'manifest',
                href: '/manifest.webmanifest'
            },
            {
                rel: 'icon',
                href: '/favicon.ico',
                sizes: '48x48'
            },
            {
                rel: 'icon',
                type: 'image/svg+xml',
                href: '/favicon.svg'
            },
            {
                rel: 'apple-touch-icon',
                href: '/apple-touch-icon.png'
            },
            {
                rel: 'stylesheet',
                href: appCss
            }
        ]
    }),
    shellComponent: RootDocument
});

type Match = {
    pathname: string,
    search: object
};

// Публічна адреса сторінки для `og:url` (i18n-routing, D8). Останній матч —
// сама сторінка: внутрішній шлях без префікса (`rewrite.input` його зняв) і
// search. `defaultStringifySearch` — той самий серіалізатор, яким роутер пише
// search в URL; `localizeHref` повертає префікс поточної мови. Корінь
// перераховує `head()` на кожній навігації, тож `og:url` іде за сторінкою.
function publicPath(match: Match | undefined) {
    if (!match) {
        return undefined;
    }

    return localizeHref(`${ match.pathname }${ defaultStringifySearch(match.search) }`, { locale: getLocale() });
}

type Props = {
    children: ReactNode
};

// Shell рендериться й на 404 та помилках — усередині того самого middleware,
// тож `lang` правильний і там. `getLocale()` — у момент рендеру: на сервері
// це мова поточного запиту з AsyncLocalStorage, у браузері — з URL.
function RootDocument(props: Props) {
    return (
        <html lang={ getLocale() }>
            <head>
                <HeadContent />
            </head>

            <body>
                { props.children }
                
                <Scripts />
            </body>
        </html>
    );
}