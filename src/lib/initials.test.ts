import { expect, test } from 'vitest';

import { initials } from './initials';

// Ініціали замість фото людини (specs/ui-kit, Person cards; D7).
test.each([
    [ 'Hoyeon', 'H' ],
    [ 'Benedict Timothy Carlton Cumberbatch', 'BC' ],
    [ 'Ольга Куриленко', 'ОК' ],
    [ '  benedict   cumberbatch ', 'BC' ],
    [ '  ', '' ],
    [ '', '' ]
])('%j → %j', (name, expected) => {
    expect(initials(name)).toBe(expected);
});
