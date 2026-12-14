// Ініціали для картки людини без фото (app-shell-design-system, D7): перші
// літери першого й останнього слова імені, великими. Одне слово — одна літера.
// `Array.from` бере символ, а не половину сурогатної пари.
export function initials(name: string) {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const first = words[ 0 ];
    const last = words.length > 1 ? words.at(-1) : undefined;

    return [ first, last ]
        .map(word => (word ? Array.from(word)[ 0 ] : ''))
        .join('')
        .toLocaleUpperCase();
}
