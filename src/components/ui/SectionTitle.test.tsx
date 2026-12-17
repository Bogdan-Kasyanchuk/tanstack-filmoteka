import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import SectionTitle from './SectionTitle';

// `as` (page-similar, D7): h1 сторінки схожих має розміри заголовка секції.
describe('SectionTitle', () => {
    test('a section heading is h2 by default', () => {
        render(<SectionTitle>Cast</SectionTitle>);

        expect(screen.getByRole('heading', { level: 2, name: 'Cast' })).toBeInTheDocument();
    });

    test('as="h1" gives a level-one heading with the same classes', () => {
        render(<SectionTitle>Cast</SectionTitle>);

        const section = screen.getByRole('heading', { level: 2 });

        render(<SectionTitle as="h1">Similar movies</SectionTitle>);

        const page = screen.getByRole('heading', { level: 1, name: 'Similar movies' });

        expect(page.className).toBe(section.className);
    });
});
