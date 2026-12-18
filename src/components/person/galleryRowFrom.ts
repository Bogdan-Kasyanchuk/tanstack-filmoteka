// З якого брейкпоінта всі фото вміщуються в один ряд (spec «Photo gallery»;
// page-person, D5). Ряд — 3 колонки, від `md` 5, від `lg` 6, від `xl` 8
// (`PhotoRow`). `base` — завжди ряд, `null` — завжди кільце.
export type RowFrom = 'base' | 'md' | 'lg' | 'xl';

const CAPACITY: [ RowFrom, number ][] = [
    [ 'base', 3 ],
    [ 'md', 5 ],
    [ 'lg', 6 ],
    [ 'xl', 8 ]
];

export function galleryRowFrom(count: number): RowFrom | null {
    return CAPACITY.find(([ , capacity ]) => count <= capacity)?.[ 0 ] ?? null;
}
