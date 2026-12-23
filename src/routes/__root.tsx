import type { QueryClient } from '@tanstack/react-query';
import { HeadContent, Scripts, createRootRouteWithContext, defaultStringifySearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import ErrorPage from '@/components/shell/ErrorPage';
import Footer from '@/components/shell/Footer';
import Header from '@/components/shell/Header';
import NotFoundPage from '@/components/shell/NotFoundPage';
import RouteAnnouncer from '@/components/shell/RouteAnnouncer';
import ScrollToTop from '@/components/shell/ScrollToTop';
import SkipLink from '@/components/shell/SkipLink';
import TabBar from '@/components/shell/TabBar';
import { CONTENT_ID, TOP_ID } from '@/components/shell/topAnchor';
import TopSentinel from '@/components/shell/TopSentinel';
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
    shellComponent: RootDocument,
    // Невідома адреса: `notFoundMode: 'fuzzy'` віддає її кореню. Помилка
    // кореня — тут же; shell навколо них дає `shellComponent` (D1, D5).
    notFoundComponent: NotFoundPage,
    errorComponent: ErrorPage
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

// Без JS обрізаний текст (`ExpandableText`, ui-kit «Expandable text») і
// згорнута секція Crew показано повністю: кнопок «Read
// more» і «Show more» без JS немає, тож обрізання сховало б їх назавжди
// (page-movie-tv-details, D8). Стиль поза шарами — він перемагає `line-clamp-*`
// і `hidden` з `@layer utilities` незалежно від порядку в документі.
//
// Таби (`[data-tabs]`, модалка епізоду; page-season-episode-modal, D5): без JS
// перемикача немає, тож список табів сховано, а всі панелі видно підряд.
// Неактивну панель ховає атрибут `hidden`, а preflight Tailwind робить це
// `display: none !important` у `@layer base` — важливе з шару перемагає будь-яке
// нешарове правило. Тому це правило — у тому ж `base`, з `!important` і вищою
// специфічністю.
//
// Люди Crew, яких згорнута секція не тримає в DOM, стоять у `<noscript>`
// (gallery-viewer-and-crew, D6). Решта відділів — прямо в сітці, тож сам
// `<noscript>` — `display: contents`: інакше він був би однією її клітинкою.
//
// Галерея фото людини (page-person, D6): кільце без JS не крутиться, тож його
// й ряд, що стоїть у парі з ним, сховано — усі фото показує сітка в `<noscript>`.
//
// Карта кар'єри (3d-person-constellation, D9): без JS видно перший відділ, тож
// перемикач нічого не робив би.
const NO_SCRIPT_CSS = [
    '[data-expandable]{-webkit-line-clamp:unset;line-clamp:none;display:block}',
    '[data-collapsible]>div{display:block}',
    '[data-collapsible] li{display:list-item}',
    '[data-collapsible]>noscript{display:contents}',
    '[data-tabs] [role=tablist]{display:none}',
    '@layer base{[data-tabs] [role=tabpanel][hidden]{display:block!important}}',
    '[data-photo-ring],[data-photo-row]{display:none}',
    '[data-career-tabs]{display:none}'
].join('');

type Props = {
    children: ReactNode
};

// Shell рендериться й на 404 та помилках — усередині того самого middleware,
// тож `lang` правильний і там. `getLocale()` — у момент рендеру: на сервері
// це мова поточного запиту з AsyncLocalStorage, у браузері — з URL.
//
// Хедер, футер і таб-бар — тут, а не в `component` кореня
// (app-shell-design-system, D1): `shellComponent` обгортає й межі помилки та
// «не знайдено», тож сторінки станів отримують shell без повторення розмітки.
// Тому shell не ходить по дані й не має коду, що кидає.
function RootDocument(props: Props) {
    return (
        <html lang={ getLocale() }>
            <head>
                <HeadContent />
                <noscript>
                    <style>{ NO_SCRIPT_CSS }</style>
                </noscript>
            </head>

            <body className="flex min-h-dvh flex-col">
                { /* Ціль «нагору» й переходу між сторінками (`RouteAnnouncer`): фокус
                    сюди — наступний Tab іде з початку документа, на `SkipLink`. */ }
                <div
                    id={ TOP_ID }
                    tabIndex={ -1 }
                    className="outline-none"
                />
                <SkipLink />
                <RouteAnnouncer />
                <TopSentinel />
                <Header />
                { /* `tabIndex` — щоб перехід до якоря «Skip to content» переніс і фокус. */ }
                <main
                    id={ CONTENT_ID }
                    tabIndex={ -1 }
                    className="flex-1 outline-none"
                >
                    { props.children }
                </main>
                <Footer />
                <TabBar />
                <ScrollToTop variant="floating" />

                <Scripts />
            </body>
        </html>
    );
}