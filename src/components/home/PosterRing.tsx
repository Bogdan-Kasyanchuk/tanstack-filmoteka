import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { RING_POSTER_SIZES } from '@/lib/imageSizes';
import { mod } from '@/lib/mod';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { ringSlots } from './ringSlots';

type Props = {
    items: HeroItem[],
    // Необмежена позиція каруселі (D1): кут кільця — від неї, а не від індексу.
    position: number,
    // Місце й розмір блоку кільця в hero.
    className?: string
};

// CSS-3D-кільце постерів hero (page-home, D3; дошки Main / Mobile, R3F, Projector).
// У зміні 13 воно стане fallback'ом R3F-сцени — тому окремий компонент
// з тими самими пропсами, що отримає сцена.
//
// - Декор: `aria-hidden` і `pointer-events-none` — назву поточного фільму дає
//   текст hero, а кліків кільце не приймає (Відхилення 1).
// - Три шари трансформацій, бо в кожного свій `transform`: обгортка
//   похитується (`animate-sway`), кільце повертається на −36° · position з
//   переходом, слоти стоять на своїх кутах на відстані `--ring-radius`.
// - Слотів 10 над 20 фільмами (`ringSlots`): спереду завжди поточний, а слот,
//   що міняє фільм, стоїть позаду.
// - Розміри desktop / mobile — CSS-змінна й класи з `md:`, не JS: SSR і
//   браузер дають ту саму розмітку.
// - Під reduced motion глобальне правило гасить і похитування, і перехід:
//   кільце стає на місце без анімації.
export default function PosterRing(props: Props) {
    const slots = ringSlots(props.position, props.items.length);
    const step = slots.length ? 360 / slots.length : 0;
    const front = slots.length ? mod(props.position, slots.length) : -1;

    return (
        <div
            aria-hidden="true"
            className={
                cn([
                    'pointer-events-none perspective-midrange [--ring-radius:210px]',
                    'md:perspective-distant md:[--ring-radius:360px]',
                    props.className
                ])
            }
        >
            <div className="absolute top-1/2 left-1/2 size-0 transform-3d animate-sway">
                <div
                    className="absolute size-0 transition-transform duration-800 ease-out transform-3d"
                    style={ { transform: `rotateY(${ -step * props.position }deg)` } }
                    data-ring
                >
                    { slots.map((movieIndex, slot) => {
                        const movie = props.items[ movieIndex ];
                        const isFront = slot === front;

                        return (
                            <div
                                key={ slot }
                                data-front={ isFront }
                                className={
                                    cn([
                                        'absolute -top-19 -left-12 isolate h-37.5 w-25 overflow-hidden rounded-12 bg-panel shadow-ring-poster transition-shadow duration-800',
                                        'md:-top-28 md:-left-19 md:h-56.25 md:w-37.5',
                                        { 'shadow-ring-poster-lit': isFront }
                                    ])
                                }
                                style={ { transform: `rotateY(${ step * slot }deg) translateZ(var(--ring-radius))` } }
                            >
                                <TmdbImage
                                    kind="poster"
                                    path={ movie?.posterPath ?? null }
                                    alt=""
                                    sizes={ RING_POSTER_SIZES }
                                    priority={ movieIndex === 0 }
                                    lowPriority={ movieIndex !== 0 }
                                    className={
                                        cn([
                                            'size-full object-cover transition-[filter] duration-800',
                                            { 'brightness-45 saturate-70': !isFront }
                                        ])
                                    }
                                />
                            </div>
                        );
                    }) }
                </div>
            </div>
        </div>
    );
}
