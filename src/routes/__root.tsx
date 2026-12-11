import type { QueryClient } from '@tanstack/react-query';
import { HeadContent, Scripts, createRootRouteWithContext } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { getAppUrl } from '@/lib/appUrl';
import { seo } from '@/lib/seo';
import appCss from '@/styles/app.css?url';

// Контекст роутера — QueryClient поточного запиту (src/router.tsx): loader'и
// беруть його як `context.queryClient` для `ensureQueryData`.
type RouterContext = {
    queryClient: QueryClient
};

export const Route = createRootRouteWithContext<RouterContext>()({
    loader: () => getAppUrl(),
    staleTime: Infinity,
    head: ({ loaderData }) => ({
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
            ...seo({ appUrl: loaderData })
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

type Props = {
    children: ReactNode
};

function RootDocument(props: Props) {
    return (
        <html lang="en">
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