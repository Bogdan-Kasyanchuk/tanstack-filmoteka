// Адреси картинок TMDB (app-shell-design-system, D6; баг 8.1, O11).
// Чисті функції без React: їх беруть і `TmdbImage`, і `head()` для preload.
//
// Ширини — з `/configuration` TMDB, свої для кожного типу картинки. `original`
// не входить у жоден набір: 1–3 MB під затемненням бекдропа нічого не дають.

const BASE = 'https://image.tmdb.org/t/p';

type Size<TWidth extends number = number> = {
    // Сегмент адреси TMDB.
    size: string,
    // Ширина в пікселях — дескриптор `w` у srcset.
    width: TWidth
};

// Літерали ширин лишаються в типі — з них `ImageWidth`.
const byWidth = <const TWidth extends number>(widths: TWidth[]): Size<TWidth>[] => widths.map(width => ({ size: `w${ width }`, width }));

const SIZES = {
    poster: byWidth([ 92, 154, 185, 342, 500, 780 ]),
    backdrop: byWidth([ 300, 780, 1280 ]),
    // h632 — за висотою; для srcset переводимо в ширину кадру 2:3.
    profile: [ ...byWidth([ 45, 185 ]), { size: 'h632', width: 421 as const } ],
    logo: byWidth([ 45, 92, 154, 185, 300, 500 ]),
    still: byWidth([ 92, 185, 300 ])
} satisfies Record<string, Size[]>;

export type ImageKind = keyof typeof SIZES;

// Ширини, які TMDB має для типу: `ImageWidth<'poster'>` — 92 | 154 | … | 780.
export type ImageWidth<TKind extends ImageKind> = (typeof SIZES)[ TKind ][ number ][ 'width' ];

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

// Адреса текстури для 3D-сцени (r3f-foundation, D6). WebGL бере картинку лише з
// дозволом CORS, а CDN TMDB дає його тільки на запит з `Origin` і без
// `Vary: Origin`. Якщо `<img>` уже поклав ту саму адресу в кеш, Chromium дістає
// відповідь без дозволу й відмовляє. `?texture` — окремий запис у кеші.
export function tmdbTextureUrl<TKind extends ImageKind>(kind: TKind, path: string, width: ImageWidth<TKind>) {
    const sizes: Size[] = SIZES[ kind ];

    return `${ url(sizes.find(size => size.width === width)!, path) }?texture`;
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
