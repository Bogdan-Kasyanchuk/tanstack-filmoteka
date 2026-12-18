// Правило «який запит шукаємо» (зміна search, D2; баг 2.4) — одне для роуту
// `/search`, поля й попапа. Число є і в тексті `label_search_min_length`.
export const MIN_QUERY_LENGTH = 3;

// Обрізаний запит, якщо він діє, інакше `null`. Довжина — в символах, а не в
// одиницях UTF-16: емодзі — один символ.
export function activeQuery(text: string) {
    const query = text.trim();

    return [ ...query ].length >= MIN_QUERY_LENGTH ? query : null;
}

// Чи текст уже не порожній, але ще закороткий — тоді під полем підказка.
export function isTooShort(text: string) {
    return text.trim() !== '' && activeQuery(text) === null;
}

// Роутер читає search через `JSON.parse`: `?query=1917` з форми без JS чи з
// ручної адреси приходить числом, `?query=true` — boolean. Це теж текст.
// Масив чи об'єкт лишається як є: схема роуту його відхилить (404).
export function toText(value: unknown) {
    return typeof value === 'number' || typeof value === 'boolean' || value === null ? String(value) : value;
}
