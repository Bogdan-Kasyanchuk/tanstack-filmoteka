import cn from '@/lib/cn';

// Сітка карток (D7, D11): 3 колонки до md, далі `auto-fill` від 200px
// (`card-grid` з app.css). Одна на сітку й її скелетон — розміри карток
// мусять збігатися.
export const CARD_GRID = cn([
    'grid grid-cols-3 gap-x-2 gap-y-4',
    'md:card-grid md:gap-x-6 md:gap-y-9'
]);

// Перший ряд сітки (5 карток на desktop 1280) — над згином: картинки
// вантажаться одразу (`priority`), решта — ліниво.
export const FIRST_ROW = 5;
