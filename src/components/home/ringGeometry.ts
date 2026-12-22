// Геометрія 3D-кільця hero (3d-home-poster-ring, D2, D7) — та сама, що в
// `PosterRing`: постери сцени стають рівно на місця плоских. Одиниця сцени —
// 100 px. Без three.js: числа беруть і тести, зокрема e2e.

import { mod } from '@/lib/mod';

export type RingSize = {
    // Постер.
    width: number,
    height: number,
    radius: number,
    // Відстань камери від центра кільця, як `perspective` у CSS.
    perspective: number,
    // Зменшення всього блоку кільця (`scale-95`).
    scale: number
};

export const RING_MOBILE: RingSize = { width: 1, height: 1.5, radius: 2.1, perspective: 8, scale: 1 };
// Від `md`.
export const RING_DESKTOP: RingSize = { width: 1.5, height: 2.25, radius: 3.6, perspective: 12, scale: 0.95 };

export type RingPosition = {
    x: number,
    z: number,
    // Поворот постера навколо вертикальної осі, радіани.
    angle: number
};

// Кут огляду камери (градуси, по вертикалі), з яким площина z = 0 має на
// полотні заввишки `canvasHeight` px масштаб 1:1 — одиниця сцени займає 100 px.
export function cameraFov(canvasHeight: number, perspective: number) {
    return (2 * Math.atan(canvasHeight / 100 / 2 / perspective) * 180) / Math.PI;
}

// Скільки пікселів екрана проходить передній постер, коли кільце повертається
// на один крок: дуга `кут · R`, збільшена перспективою, бо постер ближчий до
// камери за центр кільця. Стільки ж має пройти палець.
export function ringStepWidth(ring: RingSize, count: number) {
    const arc = ((2 * Math.PI) / count) * ring.radius;
    const zoom = ring.perspective / (ring.perspective - ring.radius);

    return arc * zoom * ring.scale * 100;
}

// Де стоїть постер слота, коли кільце не повернуте. Вісь `x` — праворуч, `z` — до
// глядача; слот 0 — спереду. Те саме, що в CSS `rotateY(angle) translateZ(radius)`.
export function ringPosition(slot: number, count: number, radius: number): RingPosition {
    const angle = (2 * Math.PI * slot) / count;

    const x = radius * Math.sin(angle);
    const z = radius * Math.cos(angle);

    return { angle, x, z };
}

// Наскільки видно рамку постера, повернутого на `angle` від глядача: 1 — він
// спереду, 0 — за крок від переднього й далі.
export function frameOpacity(angle: number, count: number) {
    const distance = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));

    return Math.max(0, 1 - (distance * count) / (2 * Math.PI));
}

// На скільки кроків постер слота від переднього, коли карусель стоїть на
// `position`: 0 — він спереду, 1 — наступний, −1 — попередній. Для десяти слотів —
// від −4 до 5, те саме вікно, що в `ringSlots`.
export function slotDelta(slot: number, position: number, count: number): number {
    const back = Math.ceil(count / 2) - 1;

    return mod(slot - position + back, count) - back;
}
