import { fireEvent, screen } from '@testing-library/react';
import type { MouseEvent } from 'react';
import { expect, test, vi } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import IconLink from './IconLink';

// Кнопка-посилання, що вміє відкрити попап замість переходу (зміна search, D9).
test('onClick can cancel the navigation; the link announces its popup', async () => {
    const onClick = vi.fn((event: MouseEvent) => {
        event.preventDefault();
    });
    const { router } = await renderAtUrl(
        <IconLink
            to="/search"
            label="Search"
            hasPopup="dialog"
            onClick={ onClick }
        >
            ?
        </IconLink>,
        '/movies'
    );
    const link = screen.getByRole('link', { name: 'Search' });

    expect(link).toHaveAttribute('href', '/search');
    expect(link).toHaveAttribute('aria-haspopup', 'dialog');

    fireEvent.click(link);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe('/movies');
});
