import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { renderAtUrl } from '../../../tests/unit/router';

import SearchTrigger from './SearchTrigger';

// Кнопка пошуку хедера (зміна search, D9; spec «Search popup»).

beforeEach(() => {
    stubDialog();
});

afterEach(() => {
    unstubDialog();
});

async function renderTrigger() {
    // Дані попапа тут не потрібні: запити вимкнено.
    const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
    const view = await renderAtUrl(
        <QueryClientProvider client={ client }>
            <SearchTrigger />
        </QueryClientProvider>,
        '/movies'
    );

    return { ...view, client };
}

function trigger() {
    return screen.getByRole('link', { name: 'Search movies, TV shows and people' });
}

describe('SearchTrigger', () => {
    test('a link to the search page; nothing is loaded while the popup is closed', async () => {
        const { client } = await renderTrigger();

        expect(trigger()).toHaveAttribute('href', '/search');
        expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(client.getQueryCache().getAll()).toHaveLength(0);
    });

    test('a click opens the popup, the address stays', async () => {
        const { router } = await renderTrigger();

        fireEvent.click(trigger());

        expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/movies');
    });

    test('Ctrl/Cmd-click is left to the browser', async () => {
        await renderTrigger();

        fireEvent.click(trigger(), { metaKey: true });
        fireEvent.click(trigger(), { ctrlKey: true });

        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('every opening starts from an empty field and All', async () => {
        await renderTrigger();

        fireEvent.click(trigger());
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'the' } });
        fireEvent.click(screen.getByRole('button', { name: 'Movies' }));
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(screen.queryByRole('dialog')).toBeNull();

        fireEvent.click(trigger());
        expect(screen.getByRole('textbox')).toHaveValue('');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    });
});
