// Адреси картинок TMDB (app-shell-design-system, D6; баг 8.1, O11).
// Чисті функції без React: їх беруть і `TmdbImage`, і `head()` для preload.
//
// Ширини — з `/configuration` TMDB, свої для кожного типу картинки. `original`
// не входить у жоден набір: 1–3 MB під затемненням бекдропа нічого не дають.

const BASE = 'https://image.tmdb.org/t/p';

type Size = {
    // Сегмент адреси TMDB.
    size: string,
    // Ширина в пікселях — дескриптор `w` у srcset.
    width: number
};

const byWidth = (widths: number[]): Size[] => widths.map(width => ({ size: `w${ width }`, width }));

const SIZES = {
    poster: byWidth([ 92, 154, 185, 342, 500, 780 ]),
    backdrop: byWidth([ 300, 780, 1280 ]),
    // h632 — за висотою; для srcset переводимо в ширину кадру 2:3.
    profile: [ ...byWidth([ 45, 185 ]), { size: 'h632', width: 421 } ],
    logo: byWidth([ 45, 92, 154, 185, 300, 500 ]),
    still: byWidth([ 92, 185, 300 ])
} satisfies Record<string, Size[]>;

export type ImageKind = keyof typeof SIZES;

function url(size: Size, path: string) {
    return `${ BASE }/${ size.size }${ path }`;
}

export function tmdbSrcSet(kind: ImageKind, path: string) {
    return SIZES[ kind ].map(size => `${ url(size, path) } ${ size.width }w`).join(', ');
}

// Запасний `src` для браузерів без srcset — середній розмір набору.
export function tmdbSrc(kind: ImageKind, path: string) {
    const sizes: Size[] = SIZES[ kind ];

    return url(sizes[ Math.floor(sizes.length / 2) ]!, path);
}

type PreloadInput = {
    kind: ImageKind,
    path: string,
    sizes: string
};

// `<link rel="preload">` для головної картинки сторінки (LCP) — у
// `head().links` роуту. `imageSrcSet` / `imageSizes` — ті самі, що в `<img>`,
// інакше браузер завантажить інший варіант і preload пропаде.
export function tmdbPreloadLink(input: PreloadInput) {
    return {
        rel: 'preload',
        as: 'image',
        imageSrcSet: tmdbSrcSet(input.kind, input.path),
        imageSizes: input.sizes,
        fetchPriority: 'high'
    } as const;
}
