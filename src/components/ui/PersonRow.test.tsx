import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import PersonRow from './PersonRow';

// spec ui-kit «Person rows»; page-movie-tv-details, D10.

const fincher = { id: 7467, name: 'David Fincher', profilePath: '/tpEczFclQZeKAiCeKZZ0adRvtfz.jpg' };

describe('PersonRow', () => {
    test('a crew row links to the person, named by the name and the jobs', async () => {
        await renderAtUrl(<PersonRow
            person={ fincher }
            subtitle="Director, Screenplay"
        />, '/movies/550');

        const link = screen.getByRole('link', { name: 'David Fincher Director, Screenplay' });

        expect(link).toHaveAttribute('href', '/people/7467');
        expect(link.querySelector('img')).toHaveAttribute('alt', '');
        expect(link.querySelector('img')).toHaveAttribute('sizes', '44px');
    });

    test('keeps the language of the page', async () => {
        await renderAtUrl(<PersonRow person={ fincher } />, '/uk/movies/550');

        expect(screen.getByRole('link', { name: 'David Fincher' })).toHaveAttribute('href', '/uk/people/7467');
    });

    test('a row without a photo shows initials', async () => {
        await renderAtUrl(<PersonRow
            person={ { ...fincher, profilePath: null } }
            subtitle="Director"
        />, '/movies/550');

        const link = screen.getByRole('link', { name: 'David Fincher Director' });

        expect(link.querySelector('img')).toBeNull();
        expect(link).toHaveTextContent(/^DF/);
    });
});
