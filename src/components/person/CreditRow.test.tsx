import { screen } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';

import { renderAtUrl } from '../../../tests/unit/router';

import CreditRow from './CreditRow';
import { type Credit, filmographyGroups } from './filmographyGroups';

// spec «Filmography by department»; page-person, D4.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let credits: Credit[];

beforeAll(async () => {
    const person = await loadPerson({ id: 17288, locale: 'en' });

    credits = filmographyGroups(person).flatMap(group => group.credits);
});

function credit(key: string, patch: Partial<Credit> = {}): Credit {
    return { ...credits.find(item => item.card.key === key)!, ...patch };
}

async function renderRow(value: Credit, url = '/people/17288') {
    await renderAtUrl(<CreditRow credit={ value } />, url);

    return screen.getByRole('link');
}

describe('CreditRow', () => {
    test('a movie role: one link with the title, the character, the type and the year', async () => {
        const link = await renderRow(credit('movie-1233575'));

        expect(link).toHaveAttribute('href', '/movies/1233575');
        expect(link).toHaveAccessibleName('Black Bag as George Woodhouse Movie 2025');
    });

    // Баг 5.5: рік — перша участь людини (2012), а не старт шоу (1996).
    test('a TV role: episodes and the year of the first appearance', async () => {
        expect(await renderRow(credit('tv-2224'))).toHaveAccessibleName('The Daily Show as Self · 1 episode TV 2012');
    });

    test('in Ukrainian', async () => {
        const link = await renderRow(credit('tv-2224'), '/uk/people/17288');

        expect(link).toHaveAttribute('href', '/uk/tv-shows/2224');
        expect(link).toHaveAccessibleName('The Daily Show як Self · 1 епізод Телешоу 2012');
    });

    test('a crew credit shows the job', async () => {
        expect(await renderRow(credit('movie-956262'))).toHaveAccessibleName('The Kitchen as Executive Producer Movie 2023');
    });

    test('the poster is decorative; without it — the icon', async () => {
        const row = credit('movie-1233575');

        await renderRow(row);
        expect(document.querySelector('img')).toHaveAttribute('alt', '');

        document.body.innerHTML = '';

        await renderRow({ ...row, card: { ...row.card, posterPath: null } });
        expect(document.querySelector('img')).toBeNull();
        expect(document.querySelector('svg')).not.toBeNull();
    });

    test('unknown role, episodes and year leave no empty elements', async () => {
        const row = credit('tv-2224', { roles: null, episodeCount: null });
        const link = await renderRow({ ...row, card: { ...row.card, date: null } });

        expect(link).toHaveAccessibleName('The Daily Show TV');
        expect(link.querySelectorAll('span:empty')).toHaveLength(0);
    });

    // `credit-lazy` обрізає все за межами рядка.
    test('the focus ring is drawn inside the row', async () => {
        expect(await renderRow(credit('movie-1233575'))).toHaveClass('focus-visible:-outline-offset-2');
    });
});
