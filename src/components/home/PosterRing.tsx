import TmdbImage from '@/components/ui/TmdbImage';
import { breakpoints } from '@/lib/breakpoints';
import cn from '@/lib/cn';
import { useRingDrag } from '@/lib/hooks/useRingDrag';
import { RING_POSTER_SIZES } from '@/lib/imageSizes';
import { mod } from '@/lib/mod';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { RING_DESKTOP, RING_MOBILE, ringStepWidth, slotDelta } from './ringGeometry';
import { ringSlots } from './ringSlots';

type Props = {
    items: HeroItem[],
    // Необмежена позиція каруселі (D1): кут кільця — від неї, а не від індексу.
    position: number,
    // На скільки фільмів зсунутися: додатне — до наступних.
    onMove: (delta: number) => void,
    // Відкрити сторінку поточного фільму.
    onOpen: () => void,
    // Кільце взяли (`true`) і відпустили (`false`).
    onDragChange: (dragging: boolean) => void,
    // Місце й розмір блоку кільця в hero.
    className?: string
};

// CSS-3D-кільце постерів hero (page-home, D3; дошки Main / Mobile, R3F, Projector).
// Місця й розміри постерів — ще й у `ringGeometry.ts` (крок перетягування,
// 3D-двійник `PosterRingScene` на `/e2e-ring`): змінюєш тут, зміни й там.
//
// - Для допоміжних технологій — декор (`aria-hidden`): назву поточного фільму дає
//   текст hero, а все, що вміють жести, є й кнопками.
// - Жести (3d-home-poster-ring, D7): клік по передньому постеру відкриває фільм,
//   по іншому — виводить його наперед; перетягування — `useRingDrag`. Поки
//   тягнуть, кут — позиція плюс частка кроку, без переходу й похитування.
//   `pointer-events-auto` — бо шар декору hero вказівник пропускає.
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
    const drag = useRingDrag({
        stepWidth: () => {
            const desktop = window.matchMedia(`(min-width: ${ breakpoints.md }px)`).matches;

            return ringStepWidth(desktop ? RING_DESKTOP : RING_MOBILE, slots.length);
        },
        onMove: props.onMove,
        onDragChange: props.onDragChange
    });
    const front = slots.length ? mod(props.position, slots.length) : -1;

    return (
        <div
            { ...drag.handlers }
            aria-hidden="true"
            className={
                cn(
                    [
                        'pointer-events-auto touch-pan-y touch-pinch-zoom perspective-midrange select-none [--ring-radius:210px]',
                        'md:perspective-distant md:[--ring-radius:360px]'
                    ],
                    { 'cursor-grabbing': drag.dragging },
                    props.className
                )
            }
        >
            <div
                className={
                    cn(
                        'absolute top-1/2 left-1/2 size-0 transform-3d animate-sway',
                        { '[animation-play-state:paused]': drag.dragging }
                    )
                }
                data-sway
            >
                <div
                    className={
                        cn(
                            'absolute size-0 transition-transform duration-800 ease-out transform-3d',
                            { 'transition-none': drag.dragging }
                        )
                    }
                    // `0 -`: унарний мінус дав би «-0deg».
                    style={ { transform: `rotateY(${ 0 - step * (props.position + drag.offset) }deg)` } }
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
                                        { 'shadow-ring-poster-lit': isFront, 'cursor-pointer': !drag.dragging }
                                    ])
                                }
                                style={ { transform: `rotateY(${ step * slot }deg) translateZ(var(--ring-radius))` } }
                                onClick={ () => {
                                    const delta = slotDelta(slot, props.position, slots.length);

                                    if (delta === 0) {
                                        props.onOpen();
                                    } else {
                                        props.onMove(delta);
                                    }
                                } }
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
