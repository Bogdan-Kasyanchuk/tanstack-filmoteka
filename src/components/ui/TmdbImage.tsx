import { type ImageKind, tmdbSrc, tmdbSrcSet } from '@/lib/tmdbImage';

// Пропорції типу: `width` / `height` резервують місце ще до CSS, тож сторінка
// не стрибає, поки картинка вантажиться.
const BOX: Record<ImageKind, [ number, number ]> = {
    poster: [ 342, 513 ],
    backdrop: [ 780, 439 ],
    still: [ 300, 169 ],
    profile: [ 185, 278 ],
    logo: [ 185, 185 ]
};

type Props = {
    kind: ImageKind,
    path: string | null,
    alt: string,
    // Ширина місця показу — константи з src/lib/imageSizes.ts.
    sizes: string,
    // Головна картинка сторінки (LCP): одразу й з високим пріоритетом.
    priority?: boolean,
    // Декор, що може почекати на вміст сторінки (постери кільця hero).
    lowPriority?: boolean,
    // Одразу, хоч і не першочергово: бекдроп hero деталей — нагорі сторінки,
    // тож `lazy` лише відклав би його (page-movie-tv-details, D9).
    eager?: boolean,
    className?: string
};

// Картинка TMDB (app-shell-design-system, D6): srcset з набору свого типу,
// без `original` (баг 8.1). Плейсхолдер — фон обгортки в картці (O13), тож
// стану «завантажено» тут немає. Без `path` — нічого: заглушку малює картка.
export default function TmdbImage(props: Props) {
    if (!props.path) {
        return null;
    }

    const [ width, height ] = BOX[ props.kind ];
    const fetchPriority = props.priority ? 'high' : props.lowPriority || props.kind === 'backdrop' ? 'low' : undefined;

    return (
        <img
            src={ tmdbSrc(props.kind, props.path) }
            srcSet={ tmdbSrcSet(props.kind, props.path) }
            sizes={ props.sizes }
            alt={ props.alt }
            width={ width }
            height={ height }
            loading={ props.priority || props.eager ? 'eager' : 'lazy' }
            fetchPriority={ fetchPriority }
            decoding="async"
            className={ props.className }
        />
    );
}
