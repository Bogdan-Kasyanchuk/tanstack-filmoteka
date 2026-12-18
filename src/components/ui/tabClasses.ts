import cn from '@/lib/cn';

// Вигляд групи фільтрів (дошки `.mchip` / `.seg`; зміна search, D7) — один для
// посилань `SearchParamTabs` і кнопок `CountTabs`: база — чипи mobile в рядку з
// прокруткою на всю ширину екрана (`-mx-5 px-5` — поверх падінгів контейнера),
// від `md` — сегменти в «пігулці» `panel`.
export const TAB_GROUP = cn([
    '-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none edge-fade',
    'md:mx-0 md:inline-flex md:flex-wrap md:gap-0 md:overflow-visible md:rounded-full md:border md:border-white/6 md:bg-panel md:p-1 md:mask-none'
]);

// Поточний пункт — `aria-current="page"` у посилання, `aria-pressed` у кнопки.
// Неактивний колір — `text-text/75` (page-lists, відхилення 2 від дошок).
export const TAB = cn([
    'flex h-10 shrink-0 items-center rounded-full border border-white/10 px-4 text-14 font-semibold whitespace-nowrap text-text/75 transition hover:border-white/20 hover:bg-white/8 hover:text-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-bg aria-[current=page]:border-white aria-[current=page]:bg-white aria-[current=page]:text-bg',
    'md:h-auto md:min-h-10 md:border-0 md:py-2 md:hover:bg-transparent md:aria-pressed:bg-white md:aria-[current=page]:bg-white'
]);
