import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { m } from '@/paraglide/messages';

// Сценарій Complete translations (i18n-routing, D5): обидва набори
// повідомлень однакові за складом і параметрами, без порожніх перекладів,
// а плюрали мають усі граматичні форми мови.

// Повідомлення inlang message format: рядок або варіанти (плюрал).
type Variant = {
    declarations?: string[],
    selectors?: string[],
    match: Record<string, string>
};

type Message = string | Variant[];

const read = (locale: string) => {
    const file = join(import.meta.dirname, '../../messages', `${ locale }.json`);
    const { $schema: _schema, ...messages } = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Message>;

    return messages;
};

const en = read('en');
const uk = read('uk');

// Тексти повідомлення: сам рядок або кожна гілка варіантів.
const textsOf = (message: Message) => (typeof message === 'string' ?
    [ message ]
    : message.flatMap(variant => Object.values(variant.match)));

// Параметри: `{name}` у рядку або `input name` у декларації варіантів.
// Локальні змінні варіантів (`{countText}`) параметрами не є.
const inputsOf = (message: Message) => (typeof message === 'string' ?
    [ ...message.matchAll(/\{(\w+)\}/g) ].map(match => match[ 1 ])
    : message.flatMap(variant => variant.declarations ?? [])
        .map(declaration => /^input (\w+)$/.exec(declaration)?.[ 1 ])
        .filter(Boolean)
).toSorted();

// Категорії плюрала з ключів гілок: `countPlural=few` → `few`.
const pluralCategoriesOf = (message: Message) => (typeof message === 'string' ?
    []
    : message.flatMap(variant => Object.keys(variant.match).map(key => key.split('=')[ 1 ]))
).toSorted();

const countKeys = Object.keys(en).filter(key => key.startsWith('count_'));

describe('messages', () => {
    test('English and Ukrainian have the same keys', () => {
        expect(Object.keys(uk).toSorted()).toEqual(Object.keys(en).toSorted());
    });

    test.each([ [ 'en', en ], [ 'uk', uk ] ] as const)('no empty %s translation', (_locale, messages) => {
        const empty = Object.entries(messages)
            .filter(([ , message ]) => textsOf(message).some(text => !text.trim()))
            .map(([ key ]) => key);

        expect(empty).toEqual([]);
    });

    test('every message takes the same inputs in both languages', () => {
        const mismatched = Object.keys(en)
            .filter(key => uk[ key ] !== undefined)
            .filter(key => inputsOf(en[ key ]!).join() !== inputsOf(uk[ key ]!).join());

        expect(mismatched).toEqual([]);
    });

    test('counts exist: votes, seasons, episodes', () => {
        expect(countKeys).toEqual(expect.arrayContaining([ 'count_votes', 'count_seasons', 'count_episodes' ]));
    });

    test.each(countKeys)('%s has every plural form of both languages', key => {
        expect(pluralCategoriesOf(en[ key ]!)).toEqual([ 'one', 'other' ]);
        expect(pluralCategoriesOf(uk[ key ]!)).toEqual([ 'few', 'many', 'one', 'other' ]);
    });

    test.each([
        [ 1, '1 голос' ],
        [ 3, '3 голоси' ],
        [ 5, '5 голосів' ],
        [ 21, '21 голос' ],
        [ 1.5, '1,5 голосу' ]
    ])('Ukrainian plural: %s → %s', (count, text) => {
        expect(m.count_votes({ count }, { locale: 'uk' })).toBe(text);
    });

    test.each([
        [ 1, '1 vote' ],
        [ 5, '5 votes' ]
    ])('English plural: %s → %s', (count, text) => {
        expect(m.count_votes({ count }, { locale: 'en' })).toBe(text);
    });

    test('the number in a count is formatted in the page language', () => {
        expect(m.count_votes({ count: 31245 }, { locale: 'en' })).toBe('31,245 votes');
        expect(m.count_votes({ count: 31245 }, { locale: 'uk' })).toBe('31 245 голосів');
    });
});
