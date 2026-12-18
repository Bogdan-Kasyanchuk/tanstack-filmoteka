import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import SearchControls from './SearchControls';

// Поле й фільтри сторінки (зміна search, D4–D7; spec «Search page content»,
// «Search page without a query», «Search as you type»).

function renderControls(url: string, query = '') {
    return renderAtUrl(
        <SearchControls
            query={ query }
            type="movie"
            adult={ false }
        />,
        url
    );
}

function field() {
    return screen.getByRole('textbox', { name: 'Search movies, TV shows and people' });
}

test('the field, the types and Adult', async () => {
    await renderControls('/search?query=the&type=movie', 'the');

    const types = within(screen.getByRole('group', { name: 'Type' })).getAllByRole('link');

    expect(field()).toHaveValue('the');
    expect(types.map(link => link.textContent)).toEqual([ 'All', 'Movies', 'TV Shows', 'People' ]);
    expect(types.map(link => link.getAttribute('aria-current'))).toEqual([ null, 'page', null, null ]);
    expect(screen.getByRole('switch', { name: 'Adult' })).not.toBeChecked();
    expect(screen.queryByText('Type at least 3 characters')).toBeNull();
});

test('a short text — the hint', async () => {
    await renderControls('/search?query=it', 'it');

    expect(field()).toHaveAccessibleDescription('Type at least 3 characters');
});

test('Enter replaces the address: the new query, the same type, the first page', async () => {
    const { router } = await renderControls('/search?query=the&type=movie&page=3', 'the');
    const entries = router.history.length;

    fireEvent.change(field(), { target: { value: 'wire ' } });
    fireEvent.submit(screen.getByRole('search'));

    await waitFor(() => {
        expect(router.state.location.search).toEqual({ query: 'wire', type: 'movie' });
    });
    expect(router.history.length).toBe(entries);
});

test('leaving the field applies the text without the pause', async () => {
    const { router } = await renderControls('/search');

    fireEvent.change(field(), { target: { value: 'the' } });
    fireEvent.blur(field());

    await waitFor(() => {
        expect(router.state.location.search).toEqual({ query: 'the' });
    });
});
