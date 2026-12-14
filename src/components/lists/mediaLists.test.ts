import { describe, expect, test } from 'vitest';

import type { Locale } from '@/lib/locale';
import { MOVIE_LIST_TYPES, TV_LIST_TYPES } from '@/tmdb/lists';

import { MEDIA_LISTS } from './mediaLists';

// Підзаголовки — таблиця spec list-pages «List page content».
const DESCRIPTIONS = {
    movie: {
        now_playing: 'Movies that are currently in theatres',
        popular: 'Popular movies',
        top_rated: 'Movies with a top rating',
        upcoming: 'Movies that are being released soon'
    },
    tv: {
        airing_today: 'TV Shows airing today',
        on_the_air: 'TV Shows that air in the next 7 days',
        popular: 'Popular TV Shows',
        top_rated: 'TV Shows with a top rating'
    }
};

const DATA_TYPES = { movie: MOVIE_LIST_TYPES, tv: TV_LIST_TYPES };

type Text = (inputs?: object, options?: { locale?: Locale }) => string;

describe.each([ 'movie', 'tv' ] as const)('MEDIA_LISTS.%s', media => {
    const config = MEDIA_LISTS[ media ];
    // Індекс рядком: тест звіряє конфіг з переліком даних, а не з типом конфігу.
    const lists: Record<string, { label: Text, description: Text } | undefined> = config.lists;

    test('every list type of the data layer has a label and a description in both languages', () => {
        expect(Object.keys(lists).sort()).toEqual([ ...DATA_TYPES[ media ] ].sort());

        for (const type of DATA_TYPES[ media ]) {
            for (const locale of [ 'en', 'uk' ] as const) {
                expect(lists[ type ]?.label({}, { locale })).toBeTruthy();
                expect(lists[ type ]?.description({}, { locale })).toBeTruthy();
            }
        }
    });

    test('the default type is one of the list types', () => {
        expect(config.types).toContain(config.defaultType);
    });

    test('English descriptions match the spec', () => {
        for (const [ type, description ] of Object.entries(DESCRIPTIONS[ media ])) {
            expect(lists[ type ]?.description({}, { locale: 'en' })).toBe(description);
        }
    });
});
