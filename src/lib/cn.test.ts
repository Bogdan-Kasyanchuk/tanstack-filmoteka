import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import cn from './cn';

const css = readFileSync(new URL('../styles/app.css', import.meta.url), 'utf8');

function themeValues(namespace: string, name = '\\d+') {
    return [ ...css.matchAll(new RegExp(`--${ namespace }-(${ name }):`, 'g')) ].map(match => match[ 1 ]);
}

describe('cn', () => {
    test('later font size wins', () => {
        expect(cn('text-14', 'text-16')).toBe('text-16');
    });

    test('font size and text color do not conflict', () => {
        expect(cn('text-14', 'text-muted')).toBe('text-14 text-muted');
    });

    test('later radius wins', () => {
        expect(cn('rounded-12', 'rounded-16')).toBe('rounded-16');
    });

    test('accepts the grouped array form', () => {
        expect(cn([ 'flex text-14', 'md:text-16', { hidden: false } ])).toBe('flex text-14 md:text-16');
    });

    test.each(themeValues('text'))('knows text-%s from app.css', size => {
        expect(cn(`text-${ size }`, 'text-muted')).toBe(`text-${ size } text-muted`);
    });

    test.each(themeValues('shadow', '[a-z-]+'))('knows shadow-%s from app.css', name => {
        expect(cn('shadow-lg', `shadow-${ name }`)).toBe(`shadow-${ name }`);
        expect(cn(`shadow-${ name }`, 'shadow-white')).toBe(`shadow-${ name } shadow-white`);
    });

    test.each(themeValues('radius'))('knows rounded-%s from app.css', size => {
        expect(cn(`rounded-${ size }`, 'rounded-full')).toBe('rounded-full');
    });
});
