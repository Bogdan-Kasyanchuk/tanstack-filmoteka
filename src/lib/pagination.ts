// Набір номерів пагінації (app-shell-design-system, D9): перша й остання
// сторінки, поточна з сусідами, решта — «…». `slots` — скільки позицій
// влазить: 7 на desktop, 5 на mobile. Компонент рендерить обидва набори,
// а CSS показує потрібний — сервер не знає ширини екрана.

export type PaginationItem = number | 'ellipsis';

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

export function paginationItems(current: number, total: number, slots: 5 | 7): PaginationItem[] {
    if (total <= slots) {
        return range(1, total);
    }

    // Позицій між першою/останньою і «…» з одного боку.
    const side = slots - 2;

    // Початок: 7 → `1 2 3 4 5 … 65`, 5 → `1 2 3 … 65`.
    if (current < side) {
        return [ ...range(1, side), 'ellipsis', total ];
    }

    // Кінець: 7 → `1 … 61 62 63 64 65`.
    if (current > total - side + 1) {
        return [ 1, 'ellipsis', ...range(total - side + 1, total) ];
    }

    // Середина: сусідів 7 → ±1, 5 → жодного.
    const neighbours = (slots - 5) / 2;

    return [ 1, 'ellipsis', ...range(current - neighbours, current + neighbours), 'ellipsis', total ];
}
