import type { JSX } from 'react';

type Meta = JSX.IntrinsicElements[ 'meta' ];

type Options = {
    appUrl?: string,
    title?: string,
    description?: string,
    image?: string
};

export function seo({ appUrl, title, description, image }: Options): Meta[] {
    const fullTitle = title ? `${ title } | Filmoteka` : 'Filmoteka';

    const src = image ?? (appUrl ? '/og.png' : undefined);

    const imageUrl = src ? URL.parse(src, appUrl)?.href : undefined;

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
