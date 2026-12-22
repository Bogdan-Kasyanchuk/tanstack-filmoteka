export type RingDragStep = {
    // На скільки цілих кроків кільце вже пройшло: додатне — до наступних.
    steps: number,
    // Частка кроку понад них, від −0.5 до 0.5: нею кільце ще відхилене.
    rest: number
};

// Зсув вказівника → цілі кроки й залишок (gallery-viewer-and-crew, D5). Рух
// ліворуч (мінус) веде до наступних. Ширина кроку — своя в кожного кільця.
// `steps + rest` — завжди весь зсув, тож коли крок додається, кут не стрибає.
export function ringDragStep(dx: number, width: number): RingDragStep {
    const moved = (0 - dx) / width;
    // `Math.round(-0.5)` — це −0: половина ліворуч і праворуч важила б
    // по-різному. `0 -` замість унарного мінуса — щоб −0 не було ніде.
    const steps = moved < 0 ? 0 - Math.round(-moved) : Math.round(moved);

    return { steps, rest: moved - steps };
}
