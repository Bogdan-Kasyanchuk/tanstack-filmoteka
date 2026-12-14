import type { JSX } from 'react';

import { type Locale, ogLocale } from './locale';

type Meta = JSX.IntrinsicElements[ 'meta' ];

type Options = {
    appUrl?: string,
    title?: string,
    description?: string,
    image?: string,
    // Публічна адреса сторінки від кореня сайту, з мовним префіксом і search:
    // `/uk?page=2`. Задає лише корінь (i18n-routing, D8) — щоб `og:url` був один.
    url?: string,
    locale?: Locale
};

export function seo({ appUrl, title, description, image, url, locale }: Options): Meta[] {
    const fullTitle = title ? `${ title } | Filmoteka` : 'Filmoteka';

    const src = image ?? (appUrl ? '/og.png' : undefined);

    const imageUrl = src ? URL.parse(src, appUrl)?.href : undefined;

    // Відносна адреса в прев'ю непридатна, тож без appUrl тегу немає.
    const pageUrl = url && appUrl ? URL.parse(url, appUrl)?.href : undefined;

    return [
        {
            title: fullTitle
        },
        ...(
            description ?
                [
                    {
                        name: 'description',
                        content: description
                    }
                ]
                : []
        ),

        {
            property: 'og:title',
            content: fullTitle
        },
        ...(
            description ?
                [
                    {
                        property: 'og:description',
                        content: description
                    }
                ]
                : []
        ),
        {
            property: 'og:type',
            content: 'website'
        },
        {
            property: 'og:site_name',
            content: 'Filmoteka'
        },
        ...(
            pageUrl ?
                [
                    {
                        property: 'og:url',
                        content: pageUrl
                    }
                ]
                : []
        ),
        ...(
            locale ?
                [
                    {
                        property: 'og:locale',
                        content: ogLocale(locale)
                    }
                ]
                : []
        ),
        ...(
            imageUrl ?
                [
                    {
                        property: 'og:image',
                        content: imageUrl
                    }
                ]
                : []
        ),

        {
            name: 'twitter:title',
            content: fullTitle
        },
        ...(
            description ?
                [
                    {
                        name: 'twitter:description',
                        content: description
                    }
                ]
                : []
        ),
        {
            name: 'twitter:card',
            content: 'summary_large_image'
        },
        ...(
            imageUrl ?
                [
                    {
                        name: 'twitter:image',
                        content: imageUrl
                    }
                ]
                : []
        )
    ];
}
