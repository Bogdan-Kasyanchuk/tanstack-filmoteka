import { describe, expect, test } from 'vitest';

import { type TextRun, parseReviewText } from './reviewText';

// spec tmdb-data «Review text without markup»; review-text-markup, D3–D5, D7.
// Винятки — справжні рядки з вибірки відгуків TMDB (design.md, Context).

const plain = (text: string): TextRun => ({ text });
const strong = (text: string): TextRun => ({ text, strong: true });
const em = (text: string): TextRun => ({ text, em: true });
const both = (text: string): TextRun => ({ text, strong: true, em: true });

describe('emphasis', () => {
    test.each<[string, TextRun[]]>([
        [ '**x**', [ strong('x') ] ],
        [ '__x__', [ strong('x') ] ],
        [ '<strong>x</strong>', [ strong('x') ] ],
        [ '<b>x</b>', [ strong('x') ] ],
        [ '*x*', [ em('x') ] ],
        [ '_x_', [ em('x') ] ],
        [ '<em>x</em>', [ em('x') ] ],
        [ '<I class="a">x</I>', [ em('x') ] ],
        [ '**_x_**', [ both('x') ] ],
        [ '_**x**_', [ both('x') ] ],
        [ '***x***', [ both('x') ] ],
        [ '<strong><em>x</em></strong>', [ both('x') ] ],
        [ '**a _b_ c**', [ strong('a '), both('b'), strong(' c') ] ],
        [ '"*x*", (_y_).', [ plain('"'), em('x'), plain('", ('), em('y'), plain(').') ] ],
        [ '**a** **b**', [ strong('a'), plain(' '), strong('b') ] ]
    ])('%s', (raw, runs) => {
        expect(parseReviewText(raw)).toStrictEqual(runs);
    });

    test('bold and italic in a sentence', () => {
        expect(parseReviewText('**Not bad**, but _Dune_ is <em>better</em>')).toStrictEqual([
            strong('Not bad'), plain(', but '), em('Dune'), plain(' is '), em('better')
        ]);
    });

    test('nested emphasis is one run', () => {
        expect(parseReviewText('**_Finding enlightenment_**')).toStrictEqual([ both('Finding enlightenment') ]);
    });

    test('crosses a line break, but not a blank line', () => {
        expect(parseReviewText('**a\r\nb** c')).toStrictEqual([ strong('a\nb'), plain(' c') ]);
        expect(parseReviewText('**a\r\n\r\nb** c')).toStrictEqual([ plain('**a\n\nb** c') ]);
        expect(parseReviewText('<em>a\n\nb</em> c')).toStrictEqual([ plain('a\n\nb c') ]);
    });

    test('an unclosed marker inside a pair stays as text', () => {
        expect(parseReviewText('**a *b** c')).toStrictEqual([ strong('a *b'), plain(' c') ]);
    });
});

describe('not markup — stays as is', () => {
    test.each([
        'Thunderbolts* is a f**k this s**t movie, ***½, 2 * 3',
        'f**k this s**t',
        'sh*t and h*t, y*r',
        '***½',
        '****',
        '**** out of *****',
        '7* from me',
        'snake_case_name',
        'I <3 this',
        'a < b > c',
        '<spoiler>He dies</spoiler>',
        'an unpaired ** marker',
        '**Overrated **',
        '*SPN Family*remains',
        '#1 movie',
        '>_<',
        '- one',
        'array[0] and [sic] (really)',
        'AT&T, &unknown; &#0; &#99999999;'
    ])('%s', raw => {
        expect(parseReviewText(raw)).toStrictEqual([ plain(raw) ]);
    });

    test('an underscore inside emphasis', () => {
        expect(parseReviewText('_a_b_')).toStrictEqual([ em('a_b') ]);
    });

    test('an unpaired tag disappears', () => {
        expect(parseReviewText('a <em>b')).toStrictEqual([ plain('a b') ]);
        expect(parseReviewText('a</strong> b')).toStrictEqual([ plain('a b') ]);
    });
});

describe('lines', () => {
    test.each<[string, string, TextRun[]]>([
        [ 'heading', '# Title\ntext', [ strong('Title'), plain('\ntext') ] ],
        [ 'heading with emphasis', '### A _b_', [ strong('A '), both('b') ] ],
        [ 'quote', '> a\n>\n> b', [ plain('a\n\nb') ] ],
        [ 'list', '* one\n* *two*', [ plain('• one\n• '), em('two') ] ],
        [ 'rule ---', 'a\n\n---\n\nb', [ plain('a\n\nb') ] ],
        [ 'rule ___', 'a\n___\nb', [ plain('a\nb') ] ],
        [ 'rule ***', 'a\n\n***\n\nb', [ plain('a\n\nb') ] ],
        [ 'rule * * *', '* * *\nb', [ plain('b') ] ],
        [ 'CRLF', 'a\r\nb\r\n\r\nc', [ plain('a\nb\n\nc') ] ],
        [ 'several blank lines', '\n\na  \n \n\n\n  b\n\n', [ plain('a\n\nb') ] ],
        [ 'a blank line of &nbsp;', 'a\n\n&nbsp;\n\nb', [ plain('a\n\nb') ] ]
    ])('%s', (_name, raw, runs) => {
        expect(parseReviewText(raw)).toStrictEqual(runs);
    });
});

describe('HTML', () => {
    test('<br> and the end of a block are line breaks', () => {
        expect(parseReviewText('a<br>b<br />c')).toStrictEqual([ plain('a\nb\nc') ]);
        expect(parseReviewText('<p>a</p><div><span>b</span></div><p>c</p>')).toStrictEqual([ plain('a\nb\nc') ]);
    });

    test('<a> leaves its text', () => {
        expect(parseReviewText('see <a href="http://example.com/_a_">here</a>!')).toStrictEqual([ plain('see here!') ]);
    });

    test('entities become characters, once', () => {
        expect(parseReviewText('Deadpool &amp; Wolverine, &lt;em&gt;')).toStrictEqual([ plain('Deadpool & Wolverine, <em>') ]);
        expect(parseReviewText('&quot;a&apos;s&#39;&#x27;&quot;&nbsp;b &amp;lt;')).toStrictEqual([ plain('"a\'s\'\'"\u00a0b &lt;') ]);
        expect(parseReviewText('&#42;a&#42;')).toStrictEqual([ plain('*a*') ]);
    });
});

describe('links, addresses, escapes', () => {
    test('a link becomes its text, an address stays', () => {
        expect(parseReviewText('Watch at [**example**](http://example.com), more on https://example.com/a_b_c')).toStrictEqual([
            plain('Watch at '), strong('example'), plain(', more on https://example.com/a_b_c')
        ]);
    });

    test.each<[string, TextRun[]]>([
        [ '[a](http://example.com/_b_) c_', [ plain('a c_') ] ],
        [ '**[a](http://example.com)**', [ strong('a') ] ],
        [ '[a](https://example.com/Drive_(film) "Title") b', [ plain('a b') ] ],
        [ '[https://example.com](https://example.com) b', [ plain('https://example.com b') ] ],
        [ 'https://example.com/_a_/*b', [ plain('https://example.com/_a_/*b') ] ],
        [ '*https://example.com/a*', [ em('https://example.com/a') ] ],
        [ '_https://example.com/a_', [ em('https://example.com/a') ] ]
    ])('%s', (raw, runs) => {
        expect(parseReviewText(raw)).toStrictEqual(runs);
    });

    test('an escaped character is the character itself', () => {
        expect(parseReviewText('\\*a\\* \\_b\\_ \\[c](d)')).toStrictEqual([ plain('*a* _b_ [c](d)') ]);
        expect(parseReviewText('\\* a\n\\# b')).toStrictEqual([ plain('* a\n# b') ]);
    });
});

describe('no text — no runs', () => {
    test.each([ '', ' \r\n ', '---', '<p>&nbsp;</p>\n---', '<em></em>', '> ', '&#32;' ])('%j', raw => {
        expect(parseReviewText(raw)).toStrictEqual([]);
    });
});

// Відгук пише хто завгодно, а розбір іде на сервері (D5). Квадратичний перебір
// на таких рядках тривав би десятки секунд; межа з запасом на повільну машину.
test('time is linear in the length of the text', () => {
    const size = 60_000;
    const hostile = [
        '*a ', '**_', '[a', '[', '[a](', '[a](b(', '[a](b "', '<', '<em>', '<p ', '&', '&#1', '\\', 'https://', '> ', ' ', '\n', '_', '* ', '# '
    ].map(part => part.repeat(size / part.length));

    // Вкладені пари: стек росте до середини, потім уся глибина закривається.
    hostile.push('*a '.repeat(size / 6) + ' a*'.repeat(size / 6));
    hostile.push(`a${ ' '.repeat(size) }b`, `https://${ '_'.repeat(size) }`);

    const start = performance.now();

    for (const raw of hostile) {
        parseReviewText(raw);
    }

    expect(performance.now() - start).toBeLessThan(1000);
});
