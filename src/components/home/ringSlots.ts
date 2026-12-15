// Слотів у CSS-кільці hero: 10 постерів по 36° (дошки Main / Mobile).
export const RING_SLOTS = 10;

// Залишок, що для від'ємних чисел теж дає 0…m−1 (`-1 % 20 === -1` у JS).
function mod(n: number, m: number) {
    return ((n % m) + m) % m;
}

// Який фільм стоїть у кожному слоті кільця (page-home, D3).
//
// `position` — необмежена позиція каруселі (D1): кільце повернуто на
// `−36° · position`, тож спереду — слот `mod(position, 10)`. Слот k показує
// фільм з вікна позицій [position − 4, position + 5], чия позиція дає залишок
// k: спереду — поточний, з боків — сусіди. За крок вікно зсувається на одну
// позицію, і фільм міняє лише слот навпроти переднього — позаду кільця, де
// заміни не видно. Так кільце крутиться на 36° щокроку, а не перебудовується.
//
// Фільмів менше за 10 — слотів стільки, скільки фільмів, кожен фільм один раз.
//
// Повертає індекси фільмів за номером слота.
export function ringSlots(position: number, total: number, slots = RING_SLOTS): number[] {
    const count = Math.min(slots, total);
    const result = new Array<number>(count);
    // Для 10 слотів — 4 позиції позаду поточного і 5 попереду.
    const first = position - Math.ceil(count / 2) + 1;

    for (let offset = 0; offset < count; offset++) {
        const ringPosition = first + offset;

        result[ mod(ringPosition, count) ] = mod(ringPosition, total);
    }

    return result;
}
