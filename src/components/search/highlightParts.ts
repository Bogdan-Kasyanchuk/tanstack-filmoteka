export type HighlightPart = {
    text: string,
    match: boolean
};

// Ділить назву на частини зі збігом із запитом і без (D8): усі входження
// цілого запиту, без регістру. Спецсимволи RegExp у запиті — звичайний текст.
export function highlightParts(text: string, query: string): HighlightPart[] {
    const needle = query.trim();

    if (needle === '') {
        return [ { text, match: false } ];
    }

    const escaped = needle.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');

    // `split` з групою лишає й самі збіги — вони на непарних місцях.
    return text
        .split(new RegExp(`(${ escaped })`, 'giu'))
        .map((part, index) => ({ text: part, match: index % 2 === 1 }))
        .filter(part => part.text !== '');
}
