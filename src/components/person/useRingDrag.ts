import { type DragEvent, type MouseEvent, type PointerEvent, useRef, useState } from 'react';

import { ringDragStep } from './ringDragStep';

// Рух до 8 px — клік, а не перетягування (spec «Photo ring swipe»).
const THRESHOLD = 8;

type Gesture = {
    pointerId: number,
    startX: number,
    // Ширина фото: трансформації на `offsetWidth` не впливають.
    width: number,
    // Скільки цілих фото цей жест уже прогорнув.
    steps: number,
    dragging: boolean
};

const REST = { offset: 0, dragging: false };

// Перетягування кільця пальцем і мишею (spec «Photo ring swipe»;
// gallery-viewer-and-crew, D5). Обробники — на сцені з фото (`data-position`).
//
// - `offset` — частка фото, на яку кільце відхилене від поточного. Щойно вона
//   переходить половину, ціле фото йде в `onMove`, а `offset` зменшується на
//   стільки ж — в одному рендері, тож кільце не стрибає.
// - Відпустили — `offset` 0: кільце стає на найближче фото звичайним переходом.
// - Вказівник захоплюємо лише після порогу: із захопленням `click` прийшов би
//   сцені, а не фото.
// - `click` після перетягування гаситься. Прапорець скидає наступний
//   `pointerdown` (після свайпу пальцем `click` не приходить); клік з
//   клавіатури (`detail` 0) він не зачіпає.
// - Вертикальний жест забирає браузер (`touch-action` сцени) і шле
//   `pointercancel` — для нас це відпускання.
export function useRingDrag(onMove: (delta: number) => void) {
    const [ state, setState ] = useState(REST);
    const gesture = useRef<Gesture | null>(null);
    const swallowClick = useRef(false);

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

            const width = event.currentTarget.querySelector<HTMLElement>('[data-position]')?.offsetWidth;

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
                onMove(steps - current.steps);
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
