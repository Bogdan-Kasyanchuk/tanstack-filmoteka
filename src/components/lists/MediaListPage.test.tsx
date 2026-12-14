import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { mediaCard, pageOf } from '@/tmdb/schemas/cards';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { renderAtUrl } from '../../../tests/unit/router';

import MediaListPage from './MediaListPage';

// Сторінка медіа-списку (page-lists, D6; spec list-pages «List page content»)
// на фікстурі TMDB, пропущеній через ту саму схему, що й server fn.

const data = pageOf(mediaCard('movie')).parse(readFixture('movie-popular.en.json'));

async function renderPopularMovies() {
    return renderAtUrl(
        <MediaListPage
            media="movie"
            type="popular"
            page={ 1 }
            data={ data }
        />,
        '/movies?type=popular'
    );
}

describe('MediaListPage', () => {
    test('heading: crumbs, h1 and the description of the current list', async () => {
        await renderPopularMovies();

        expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Home/Movies');
        expect(screen.getByRole('heading', { level: 1, name: 'Movies' })).toBeInTheDocument();
        expect(screen.getByText('Popular movies')).toBeInTheDocument();
    });

    test('filters: every movie list, «Popular» is current', async () => {
        await renderPopularMovies();

        const group = screen.getByRole('group', { name: 'Movie lists' });
        const links = within(group).getAllByRole('link');

        expect(links.map(link => link.textContent)).toEqual([ 'Now playing', 'Popular', 'Top rated', 'Upcoming' ]);
        expect(within(group).getByRole('link', { name: 'Popular' })).toHaveAttribute('aria-current', 'page');
    });

    test('a card per record, the first row loads eagerly', async () => {
        await renderPopularMovies();

        expect(data.results).toHaveLength(20);

        const cards = within(screen.getByTestId('media-list')).getAllByRole('listitem');

        expect(cards).toHaveLength(20);

        const posters = cards.map(card => card.querySelector('img'));

        expect(posters[ 0 ]).not.toHaveAttribute('loading', 'lazy');
        expect(posters[ 19 ]).toHaveAttribute('loading', 'lazy');
    });

    test('pagination', async () => {
        await renderPopularMovies();

        expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    });
});
