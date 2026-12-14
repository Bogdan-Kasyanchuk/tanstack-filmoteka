import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { m } from '@/paraglide/messages';

import { renderAtUrl } from '../../../tests/unit/router';

import Breadcrumbs from './Breadcrumbs';
import PageHeading from './PageHeading';

// Requirement Page heading (specs/ui-kit; D8).

describe('Breadcrumbs', () => {
    test('on /uk/movies: Home links to /uk, Movies is the current page', async () => {
        await renderAtUrl(<Breadcrumbs items={ [ { label: m.nav_movies({}, { locale: 'uk' }) } ] } />, '/uk/movies');

        const nav = screen.getByRole('navigation', { name: 'Навігаційний ланцюжок' });

        expect(within(nav).getByRole('link', { name: 'Головна' })).toHaveAttribute('href', '/uk');
        expect(within(nav).queryByRole('link', { name: 'Фільми' })).not.toBeInTheDocument();
        expect(within(nav).getByText('Фільми')).toHaveAttribute('aria-current', 'page');
    });

    test('intermediate levels are links', async () => {
        await renderAtUrl(<Breadcrumbs items={ [ { label: 'Movies', to: '/movies' }, { label: '#550' } ] } />, '/movies/550');

        const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });

        expect(within(nav).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([ '/', '/movies' ]);
        expect(within(nav).getByText('#550')).toHaveAttribute('aria-current', 'page');
    });
});

describe('PageHeading', () => {
    test('breadcrumbs, a single h1 and a description', async () => {
        await renderAtUrl(
            <PageHeading
                crumbs={ [ { label: 'Movies' } ] }
                title="Movies"
                description="Now playing, popular, top rated and upcoming movies."
            />,
            '/movies'
        );

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Movies');
        expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
        expect(screen.getByText('Now playing, popular, top rated and upcoming movies.')).toBeInTheDocument();
    });
});
