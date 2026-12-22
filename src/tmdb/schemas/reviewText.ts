// Текст відгуку без розмітки (spec tmdb-data «Review text without markup»;
// review-text-markup, D1–D5; баг 5.6). Автори TMDB пишуть із markdown і HTML;
// на клієнт ідуть готові фрагменти тексту з ознаками «жирний» і «курсив».
//
// - Це не CommonMark: сумнівне лишається текстом (`f**k`, `***½`, `7*`).
// - Час лінійний (D5): текст пише хто завгодно, а розбір — на сервері. Тому
//   у виразах немає вкладених повторень, що можуть ділити той самий текст.

// Ознаки, якої немає, немає і в об'єкті: відгук без розмітки — `[{ text }]`.
export type TextRun = { text: string, strong?: true, em?: true };

type Emphasis = 'strong' | 'em';

// Шматок рядка між маркерами. `strong` і `em` — скільки виділень тут
// відкривається (+1) чи закривається (−1).
type Piece = { text: string, strong: number, em: number };

type OpenMarker = { key: string, emphasis: Emphasis[], piece: Piece };

// Абзац або окремий рядок: виділення не виходить за його межі.
type Block = { text: string, strong: boolean, blankBefore: boolean };

// Лише відомі теги: `<3` і `<spoiler>` — текст автора.
const BLOCK_END = /<br(?:\s[^<>]*|\/)?>|<\/(?:p|div|article|blockquote|ul|ol|li|h[1-6])\s*>/gi;
const OTHER_TAG = /<\/?(?:p|div|span|article|blockquote|ul|ol|li|h[1-6]|a|u|s)(?:\s[^<>]*|\/)?>/gi;
const NBSP = /&(?:nbsp|#160|#xa0);/gi;

const QUOTE = /^(?:>(?:\s+|$))+/;
// Для зірочок — рівно `***` або `* * *`: `****` — це оцінка.
const RULE = /^(?:([-_])(?:\s*\1){2,}|\*\*\*|\*(?:\s+\*){2,})$/;
const HEADING = /^#{1,6}\s+/;
const BULLET = /^\*\s+/;

const TOKEN = new RegExp([
    /\\(?<escaped>[!-/:-@[-`{-~])/,
    // Адреса без `*` і без `_` наприкінці: там це вже кінець виділення.
    /(?<address>(?:https?:\/\/|www\.)[^\s<>[\]*]*[^\s<>[\]*_])/,
    // Текст посилання — без `[`, в адресі — щонайбільше одні дужки.
    /\[(?=(?<label>(?:[^[\]\\]|\\[^\n])*)(?<target>\]\((?:[^()\s]|\([^()\s]*\))*(?:\s+"[^"\n]*")?\)))/,
    /(?<labelEnd>\])/,
    /<(?<closing>\/?)(?<tag>em|i|strong|b)(?:\s[^<>]*)?>/,
    /(?<marker>\*+|_+)/
].map(part => part.source).join('|'), 'gi');

const ENTITY = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos));/gi;
const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };

// За довжиною маркера; чотири й більше — оцінка, а не виділення.
const MARKER_EMPHASIS: Record<number, Emphasis[] | undefined> = {
    1: [ 'em' ],
    2: [ 'strong' ],
    3: [ 'strong', 'em' ]
};

const SPACE = /\s/;
const WORD = /[\p{L}\p{N}]/u;

export function parseReviewText(raw: string): TextRun[] {
    const pieces: Piece[] = [];

    for (const block of splitBlocks(raw)) {
        const parsed = parseEmphasis(block.text);

        // Блок із самих тегів (`<em></em>`) тексту не дає.
        if (parsed.every(piece => piece.text.trim() === '')) {
            continue;
        }

        if (pieces.length > 0) {
            pieces.push({ text: block.blankBefore ? '\n\n' : '\n', strong: 0, em: 0 });
        }

        if (block.strong) {
            parsed.unshift({ text: '', strong: 1, em: 0 });
            parsed.push({ text: '', strong: -1, em: 0 });
        }

        // Не `push(...parsed)`: довгий відгук переповнив би стек викликів.
        for (const piece of parsed) {
            pieces.push(piece);
        }
    }

    // Сутності — останніми й один раз: `&lt;em&gt;` — текст, а не тег.
    const runs = mergePieces(pieces).map(run => ({ ...run, text: decodeEntities(run.text) }));

    return runs.some(run => run.text.trim() !== '') ? runs : [];
}

// Рядкові правила: цитати, розділювачі, пункти, заголовки, порожні рядки.
function splitBlocks(raw: string): Block[] {
    const lines = raw
        .replace(/\r\n?/g, '\n')
        .replace(BLOCK_END, '\n')
        .replace(OTHER_TAG, '')
        // Раніше за інші сутності: це пробіл, і рядок із нього — порожній.
        .replace(NBSP, '\u00a0')
        .split('\n');
    const blocks: { lines: string[], strong: boolean, blankBefore: boolean }[] = [];
    // `continues` — рядок продовжує попередній абзац.
    let continues = false;
    let blankBefore = false;

    for (const source of lines) {
        const line = source.trim().replace(QUOTE, '');

        if (line === '' || RULE.test(line)) {
            continues = false;
            blankBefore ||= line === '';
            continue;
        }

        const strong = HEADING.test(line);
        const text = line.replace(HEADING, '').replace(BULLET, '• ');

        if (continues && !strong) {
            blocks.at(-1)!.lines.push(text);
        } else {
            blocks.push({ lines: [ text ], strong, blankBefore });
        }

        continues = !strong;
        blankBefore = false;
    }

    return blocks.map(block => ({ ...block, text: block.lines.join('\n') }));
}

// Один прохід зі стеком відкритих маркерів (D4). Маркер відкриває лише на
// початку слова, а закриває лише наприкінці, тож цензура й оцінки зірочками
// лишаються текстом. Незакритий маркер — текст, незакритий тег зникає.
function parseEmphasis(text: string): Piece[] {
    const pieces: Piece[] = [];
    const stack: OpenMarker[] = [];
    // Скільки маркерів кожного виду відкрито: без пари стек не обходимо (D5).
    const openCount = new Map<string, number>();
    let position = 0;
    let link: { labelEnd: number, end: number } | null = null;

    const add = (value: string) => {
        const piece = { text: value, strong: 0, em: 0 };

        pieces.push(piece);

        return piece;
    };

    const open = (key: string, emphasis: Emphasis[], source: string) => {
        stack.push({ key, emphasis, piece: add(source) });
        openCount.set(key, (openCount.get(key) ?? 0) + 1);
    };

    const close = (key: string) => {
        if (!openCount.get(key)) {
            return false;
        }

        for (;;) {
            const marker = stack.pop()!;

            openCount.set(marker.key, openCount.get(marker.key)! - 1);

            if (marker.key === key) {
                const end = add('');

                marker.piece.text = '';

                for (const emphasis of marker.emphasis) {
                    marker.piece[ emphasis ] += 1;
                    end[ emphasis ] -= 1;
                }

                return true;
            }
        }
    };

    const token = new RegExp(TOKEN);
    let match: RegExpExecArray | null;

    while ((match = token.exec(text))) {
        const [ source ] = match;
        const { escaped, address, label, target, labelEnd, closing, tag, marker } = match.groups!;
        const end = match.index + source.length;

        add(text.slice(position, match.index));
        position = end;

        if (escaped !== undefined || address !== undefined) {
            add(escaped ?? address!);
        } else if (label !== undefined) {
            // Далі розбираємо текст посилання, а на його `]` пропускаємо адресу.
            link = { labelEnd: end + label.length, end: end + label.length + target!.length };
        } else if (labelEnd !== undefined) {
            if (link?.labelEnd === match.index) {
                position = link.end;
                token.lastIndex = position;
            } else {
                add(source);
            }
        } else if (tag !== undefined) {
            const emphasis = /^(?:em|i)$/i.test(tag) ? 'em' : 'strong';

            if (closing) {
                close(`<${ emphasis }>`);
            } else {
                open(`<${ emphasis }>`, [ emphasis ], '');
            }
        } else if (marker !== undefined) {
            const before = text[ match.index - 1 ] ?? ' ';
            const after = text[ end ] ?? ' ';
            const emphasis = MARKER_EMPHASIS[ marker.length ];
            const opens = emphasis && !SPACE.test(after) && !WORD.test(before);
            const closes = emphasis && !SPACE.test(before) && !WORD.test(after);

            if (closes && close(marker)) {
                continue;
            }

            if (opens) {
                open(marker, emphasis, marker);
            } else {
                add(marker);
            }
        }
    }

    add(text.slice(position));

    return pieces;
}

// Шматки → фрагменти: порожні зникають, сусідні з однаковими ознаками зливаються.
function mergePieces(pieces: Piece[]): TextRun[] {
    const runs: TextRun[] = [];
    let strong = 0;
    let em = 0;

    for (const piece of pieces) {
        strong += piece.strong;
        em += piece.em;

        if (piece.text === '') {
            continue;
        }

        const last = runs.at(-1);

        if (last && !!last.strong === strong > 0 && !!last.em === em > 0) {
            last.text += piece.text;
        } else {
            runs.push({
                text: piece.text,
                ...(strong > 0 && { strong: true }),
                ...(em > 0 && { em: true })
            });
        }
    }

    return runs;
}

function decodeEntities(text: string) {
    return text.replace(ENTITY, (entity, decimal?: string, hex?: string, name?: string) => {
        if (name) {
            return NAMED_ENTITIES[ name.toLowerCase() ]!;
        }

        const code = decimal ? Number(decimal) : parseInt(hex!, 16);
        const valid = code > 0 && code <= 0x10FFFF && !(code >= 0xD800 && code <= 0xDFFF);

        return valid ? String.fromCodePoint(code) : entity;
    });
}
