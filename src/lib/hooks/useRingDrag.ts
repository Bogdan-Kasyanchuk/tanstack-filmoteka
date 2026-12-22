import { type DragEvent, type MouseEvent, type PointerEvent, useEffect, useEffectEvent, useRef, useState } from 'react';

import { ringDragStep } from '@/lib/ringDragStep';

// Рух до 8 px — клік, а не перетягування (spec «Photo ring swipe», «Hero ring
// gestures»).
const THRESHOLD = 8;

type Options = {
    // Скільки пікселів руху — один крок кільця. `stage` — елемент з
    // обробниками; 0 — тягнути нічого.
    stepWidth: (stage: HTMLElement) => number,
    // На скільки місць зсунутися: додатне — до наступних.
    onMove: (delta: number) => void,
    // Кільце взяли (`true`) і відпустили (`false`).
    onDragChange?: (dragging: boolean) => void
};

type Gesture = {
    pointerId: number,
    startX: number,
    // Ширина кроку на початку жесту.
    width: number,
    // Скільки цілих кроків цей жест уже зробив.
    steps: number,
    dragging: boolean
};

const REST = { offset: 0, dragging: false };

// Перетягування кільця пальцем і мишею: фото людини (`PhotoRing`) і постери hero
// (`PosterRingScene`); gallery-viewer-and-crew, D5; 3d-home-poster-ring, D7.
// Обробники — на елементі, що займає все місце кільця.
//
// - `offset` — частка кроку, на яку кільце відхилене від поточного місця. Щойно
//   вона переходить половину, цілий крок іде в `onMove`, а `offset` зменшується
//   на стільки ж — в одному рендері, тож кільце не стрибає.
// - Відпустили — `offset` 0: кільце стає на найближче місце звичайним переходом.
// - Вказівник захоплюємо лише після порогу: із захопленням `click` прийшов би
//   сцені, а не фото.
// - `onDragChange` — з ефекту, а не з обробників: його прибирання каже `false`
//   і тоді, коли кільце зникло посеред жесту (3D-сцена впала).
// - `click` після перетягування гаситься. Прапорець скидає наступний
//   `pointerdown` (після свайпу пальцем `click` не приходить); клік з
//   клавіатури (`detail` 0) він не зачіпає.
// - Вертикальний жест забирає браузер (`touch-action` сцени) і шле
//   `pointercancel` — для нас це відпускання.
export function useRingDrag(options: Options) {
    const [ state, setState ] = useState(REST);
    const gesture = useRef<Gesture | null>(null);
    const swallowClick = useRef(false);
    const onDragChange = useEffectEvent((dragging: boolean) => {
        options.onDragChange?.(dragging);
    });

    useEffect(() => {
        if (!state.dragging) {
            return;
        }

        onDragChange(true);

        return () => {
            onDragChange(false);
        };
    }, [ state.dragging ]);

    const release = () => {
        if (gesture.current?.dragging) {
            setState(REST);
        }

        gesture.current = null;
    };

    const handlers = {
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (!event.isPrimary || event.button !== 0) {
                return;
            }

            const width = options.stepWidth(event.currentTarget);

            swallowClick.current = false;
            gesture.current = width
                ? { pointerId: event.pointerId, startX: event.clientX, width, steps: 0, dragging: false }
                : null;
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            const current = gesture.current;

            if (!current || current.pointerId !== event.pointerId) {
                return;
            }

            // До порогу захоплення немає, тож кнопку могли відпустити поза сценою.
            if (event.buttons === 0) {
                release();

                return;
            }

            const dx = event.clientX - current.startX;

            if (!current.dragging) {
                if (Math.abs(dx) <= THRESHOLD) {
                    return;
                }

                current.dragging = true;
                swallowClick.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
            }

            const { steps, rest } = ringDragStep(dx, current.width);

            if (steps !== current.steps) {
                options.onMove(steps - current.steps);
                current.steps = steps;
            }

            setState({ offset: rest, dragging: true });
        },
        onPointerUp: release,
        onPointerCancel: release,
        onClickCapture: (event: MouseEvent<HTMLElement>) => {
            if (swallowClick.current && event.detail > 0) {
                swallowClick.current = false;
                event.stopPropagation();
            }
        },
        // Інакше браузер тягнув би саму картинку й обірвав жест.
        onDragStart: (event: DragEvent<HTMLElement>) => {
            event.preventDefault();
        }
    };

    return { ...state, handlers };
}
