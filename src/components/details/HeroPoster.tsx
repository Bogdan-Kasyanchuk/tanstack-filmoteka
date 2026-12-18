import type { ReactNode } from 'react';

import { NoImage } from '@/components/icons';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { HERO_POSTER_SIZES } from '@/lib/imageSizes';

type Props = {
    posterPath: string | null,
    title: string,
    // `profile` — фото людини (page-person, D2): інший набір ширин TMDB.
    kind?: 'poster' | 'profile',
    // Замість картинки, якої немає: за замовчуванням — іконка, у людини —
    // ініціали.
    fallback?: ReactNode
};

// Постер hero деталей (spec «Details hero»; page-movie-tv-details, D9; дошки
// Detail / MobileDetail, Projector — теплий відблиск, R3F «Depth poster»).
//
// - 350 × 525 від md, 136 × 204 на mobile; LCP сторінки: `priority`, а
//   `head()` роуту preload'ить той самий srcset з тими самими `sizes`.
// - Об'єм — CSS: перспектива 1000, `animate-tilt` (7 s туди й назад), задня
//   пластина на 14px глибше й відблиск на 1px ближче. Під reduced motion
//   анімацію гасить правило з app.css — постер стоїть рівно.
// - Постер лишається на CSS (рішення користувача 2026-12-18): зміна 14 додасть
//   сюди нахил за курсором і гіроскопом, без three.js.
// - Картинка декоративна (`alt=""`): назва тайтлу — h1 поруч.
export default function HeroPoster(props: Props) {
    return (
        <div
            className={
                cn([
                    'w-34 shrink-0 self-end perspective-hero',
                    'md:w-87.5'
                ])
            }
        >
            <div className="relative aspect-2/3 animate-tilt rounded-12 transform-3d">
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -translate-z-3.5 rounded-12 bg-black"
                />
                <div className="relative size-full overflow-hidden rounded-12 bg-panel shadow-hero-poster">
                    { props.posterPath ? (
                        <TmdbImage
                            kind={ props.kind ?? 'poster' }
                            path={ props.posterPath }
                            alt=""
                            sizes={ HERO_POSTER_SIZES }
                            className="size-full object-cover"
                            priority
                        />
                    ) : props.fallback ?? (
                        <span
                            aria-hidden="true"
                            className="flex size-full items-center justify-center bg-linear-160 from-raised to-surface"
                        >
                            <NoImage className="text-dim" />
                        </span>
                    ) }
                </div>
                <div
                    aria-hidden="true"
                    className="rounded-12 poster-glint"
                />
            </div>
        </div>
    );
}
