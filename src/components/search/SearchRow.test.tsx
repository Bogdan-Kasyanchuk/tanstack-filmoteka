import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import type { MediaCard, PersonCard } from '@/tmdb/schemas/cards';

import { renderAtUrl } from '../../../tests/unit/router';

import SearchRow from './SearchRow';

// Рядок попапа пошуку (зміна search, D8; spec «Search preview in the popup»).

const ODYSSEY: MediaCard = {
    key: 'movie-1',
    media: 'movie',
    id: 1,
    title: 'The Odyssey',
    posterPath: '/odyssey.jpg',
    date: '2026-07-15',
    score: 8,
    voteCount: 900,
    adult: false
};

const INSTITUTE: MediaCard = { ...ODYSSEY, key: 'tv-2', media: 'tv', id: 2, title: 'The Institute', date: null, score: null };

const PERSON: PersonCard = {
    key: 'person-3',
    media: 'person',
    id: 3,
    name: 'Theo James',
    profilePath: null,
    department: 'Acting',
    adult: false
};

async function renderRow(card: MediaCard | PersonCard, query?: string, url = '/') {
    await renderAtUrl(
        <SearchRow
            card={ card }
            query={ query }
        />,
        url
    );

    return screen.getByRole('link');
}

function marks() {
    return [ ...document.querySelectorAll('mark') ].map(mark => mark.textContent);
}

describe('SearchRow', () => {
    test('a movie: one link, the match is marked and does not break the name', async () => {
        const link = await renderRow(ODYSSEY, 'the');

        expect(link).toHaveAttribute('href', '/movies/1');
        expect(link).toHaveAccessibleName('The Odyssey Movie · 2026 Rating 8.0');
        expect(marks()).toEqual([ 'The' ]);
        expect(document.querySelector('img')).toHaveAttribute('alt', '');
    });

    test('a match inside a word does not split the word', async () => {
        expect(await renderRow(INSTITUTE, 'stit')).toHaveAccessibleName('The Institute TV');
        expect(marks()).toEqual([ 'stit' ]);
    });

    test('a TV show without a year and a rating leaves no empty elements', async () => {
        const link = await renderRow(INSTITUTE);

        expect(link).toHaveAttribute('href', '/tv-shows/2');
        expect(link).toHaveAccessibleName('The Institute TV');
        expect(link.querySelectorAll('span:empty')).toHaveLength(0);
        expect(marks()).toEqual([]);
    });

    test('a person without a photo: initials, type and department', async () => {
        const link = await renderRow(PERSON, 'the');

        expect(link).toHaveAttribute('href', '/people/3');
        expect(link).toHaveAccessibleName('Theo James Person · Acting');
        expect(screen.getByText('TJ')).toHaveAttribute('aria-hidden', 'true');
    });

    test('in Ukrainian', async () => {
        const link = await renderRow(ODYSSEY, 'the', '/uk');

        expect(link).toHaveAttribute('href', '/uk/movies/1');
        expect(link).toHaveAccessibleName('The Odyssey Фільм · 2026 Оцінка 8,0');
    });
});
