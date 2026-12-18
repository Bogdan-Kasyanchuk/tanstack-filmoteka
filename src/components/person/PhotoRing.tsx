import { useHydrated } from '@tanstack/react-router';

import { useHeroCarousel } from '@/components/home/useHeroCarousel';
import { ChevronLeft, ChevronRight } from '@/components/icons';
import IconButton from '@/components/ui/IconButton';
import cn from '@/lib/cn';
import { PHOTO_RING_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Photo } from '@/tmdb/schemas/details';

import GalleryPhoto from './GalleryPhoto';
import { ringWindow } from './ringWindow';

type Props = {
    photos: readonly Photo[],
    className?: string
};

// CSS-3D-кільце фото (spec «Photo gallery», «Photo ring controls»; page-person,
// D6; дошки Person / MobilePerson / PersonGallery). Споріднене з `PosterRing`,
// але увігнуте: глядач усередині, фото стоять перед ним дугою.
//
// - Слот: `rotateY(−θ · p) translateZ(−R)` — від'ємний радіус ставить фото
//   лицем до центру, від'ємний кут — наступне праворуч. Кільце повертається на
//   `θ · position`, обгортка підсуває його до глядача на `D` і похитується.
//   θ, R, D — CSS-змінні (`--photo-*`) з `md:`, тож HTML сервера й браузера
//   однаковий на кожній ширині.
// - Фото — вікно з 11 позицій (`ringWindow`), ключ — позиція.
// - Стан — `useHeroCarousel` без автопрокрутки: та сама необмежена позиція.
// - Курсор кільце приймає (hover фото), тож похитування спиняється, поки він
//   на ньому: інакше фото тікало б з-під нього. `transform-3d` на слоті — для
//   збільшеного фото: без нього Chromium обрізає його по межах шару слота.
// - `aria-hidden`: номер поточного фото дає live-область — `off`, доки
//   користувач не зробить кроку. Стрілки — після гідратації, абсолютні, тож
//   нічого не зсувають. Без JS усе це ховає `[data-photo-ring]` (`__root.tsx`).
export default function PhotoRing(props: Props) {
    const hydrated = useHydrated();
    const total = props.photos.length;
    const carousel = useHeroCarousel({ total, canAutoplay: false });

    return (
        <div
            data-photo-ring=""
            className={
                cn(
                    [
                        'relative h-69.5 overflow-hidden rounded-12 border border-white/6 bg-radial-[100%_90%_at_50%_100%] from-raised to-bg to-70% [--photo-depth:380px] [--photo-radius:-420px] [--photo-step:18deg]',
                        'md:h-82.75 md:[--photo-depth:580px] md:[--photo-radius:-620px] md:[--photo-step:15.5deg]'
                    ],
                    props.className
                )
            }
        >
            <div
                aria-hidden="true"
                className="group/ring absolute inset-0 mask-x-from-88% perspective-photos"
            >
                <div
                    className={
                        cn([
                            'absolute top-26.75 left-1/2 size-0 translate-z-(--photo-depth) transform-3d',
                            'md:top-33.5'
                        ])
                    }
                >
                    <div className="size-0 animate-pan transform-3d group-hover/ring:[animation-play-state:paused]">
                        <div
                            className="size-0 transition-transform duration-800 ease-out transform-3d"
                            style={ { transform: `rotateY(calc(var(--photo-step) * ${ carousel.position }))` } }
                            data-ring
                        >
                            { ringWindow(carousel.position, total).map(({ position, index }) => (
                                <div
                                    key={ position }
                                    data-position={ position }
                                    className={
                                        cn([
                                            'absolute -top-23.25 -left-15.5 w-31 transform-3d',
                                            'md:-top-30 md:-left-20 md:w-40'
                                        ])
                                    }
                                    style={ { transform: `rotateY(calc(var(--photo-step) * ${ -position })) translateZ(var(--photo-radius))` } }
                                >
                                    <GalleryPhoto
                                        photo={ props.photos[ index ]! }
                                        alt=""
                                        sizes={ PHOTO_RING_SIZES }
                                    />
                                </div>
                            )) }
                        </div>
                    </div>
                </div>
            </div>
            <p
                aria-live={ carousel.lastChange === 'user' ? 'polite' : 'off' }
                className="sr-only"
            >
                { m.a11y_photo_position({ number: carousel.index + 1, total }) }
            </p>
            { hydrated ? (
                <div
                    role="group"
                    aria-label={ m.a11y_photo_carousel() }
                    className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2"
                >
                    <IconButton
                        label={ m.a11y_previous_photo() }
                        shape="round"
                        onClick={ carousel.previous }
                    >
                        <ChevronLeft />
                    </IconButton>
                    <span className="min-w-14 text-center text-12 font-bold whitespace-nowrap text-text tabular-nums">
                        <span className="text-white">{ carousel.index + 1 }</span>
                        { ' ' }
                        <span className="text-dim">
                            /
                            { ' ' }
                            { total }
                        </span>
                    </span>
                    <IconButton
                        label={ m.a11y_next_photo() }
                        shape="round"
                        onClick={ carousel.next }
                    >
                        <ChevronRight />
                    </IconButton>
                </div>
            ) : null }
        </div>
    );
}
