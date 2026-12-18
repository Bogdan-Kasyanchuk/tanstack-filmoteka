import { describe, expect, test } from 'vitest';

import { highlightParts } from './highlightParts';

// spec search «Search preview in the popup»; D8. Збіги — у квадратних дужках.

function marked(text: string, query: string) {
    return highlightParts(text, query).map(part => part.match ? `[${ part.text }]` : part.text).join('');
}

describe('highlightParts', () => {
    test.each([
        [ 'The Odyssey', 'the', '[The] Odyssey' ],
        [ 'Heart of the Beast', 'THE', 'Heart of [the] Beast' ],
        [ 'The Man in the Hat', ' the ', '[The] Man in [the] Hat' ],
        [ 'Дім Дракона', 'дім', '[Дім] Дракона' ],
        [ 'C++ (2020)', 'c++ (', '[C++ (]2020)' ],
        [ 'a.b', 'a.b', '[a.b]' ],
        [ 'axb', 'a.b', 'axb' ],
        [ 'Dune', 'the', 'Dune' ],
        [ 'Dune', '', 'Dune' ]
    ])('%s / %s → %s', (text, query, expected) => {
        expect(marked(text, query)).toBe(expected);
    });

    test('the parts add up to the title', () => {
        expect(highlightParts('The Man in the Hat', 'the').map(part => part.text).join('')).toBe('The Man in the Hat');
    });
});
