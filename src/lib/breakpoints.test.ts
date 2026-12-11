import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import { breakpoints } from './breakpoints';

const css = readFileSync(new URL('../styles/app.css', import.meta.url), 'utf8');

function cssBreakpoints() {
    const entries = [ ...css.matchAll(/--breakpoint-([a-z]+):\s*(\d+)px;/g) ]
        .map(match => [ match[ 1 ], Number(match[ 2 ]) ]);

    return Object.fromEntries(entries);
}

test('breakpoints.ts matches --breakpoint-* in app.css', () => {
    expect(cssBreakpoints()).toEqual(breakpoints);
});
