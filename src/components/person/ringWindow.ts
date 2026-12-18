import { mod } from '@/lib/mod';

// Скільки фото стоїть з кожного боку від поточного. На дошці видно ±4, п'яте —
// запас за краєм панелі: там одне фото з'являється, а інше зникає за крок.
const REACH = 5;

export type RingPhoto = {
    // Необмежена позиція в кільці: від неї — кут слота і ключ React.
    position: number,
    // Яке фото стоїть у цій позиції.
    index: number
};

// Вікно кільця навколо поточної позиції (page-person, D6).
//
// Не коло, як `ringSlots`: 360 / 15.5 — не ціле, тож слоти за залишком не
// зійшлися б. Позиція — ключ React: за крок решта фото лишаються собою й
// їдуть разом з кільцем, а не міняють картинку на місці. Фото менше, ніж
// місць, — повторюються, як на справжньому колі.
export function ringWindow(position: number, total: number): RingPhoto[] {
    if (total === 0) {
        return [];
    }

    return Array.from({ length: 2 * REACH + 1 }, (_, offset) => {
        const slot = position - REACH + offset;

        return { position: slot, index: mod(slot, total) };
    });
}
