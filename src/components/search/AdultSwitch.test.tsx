import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import AdultSwitch from './AdultSwitch';

// Перемикач Adult (зміна search, D6; spec «Filters during typing»).

function renderSwitch(adult: boolean, url: string) {
    return renderAtUrl(
        <AdultSwitch
            adult={ adult }
            formId="search-form"
        />,
        url
    );
}

function adultSwitch() {
    return screen.getByRole('switch', { name: 'Adult' });
}

test('reports its state', async () => {
    await renderSwitch(true, '/search?adult=true');

    expect(adultSwitch()).toBeChecked();
});

test('belongs to the search form, so it works without JavaScript', async () => {
    await renderSwitch(false, '/search');

    expect(adultSwitch()).toHaveAttribute('form', 'search-form');
    expect(adultSwitch()).toHaveAttribute('name', 'adult');
    expect(adultSwitch()).toHaveAttribute('value', 'true');
});

test('turning it on adds a history entry: same query and type, the first page', async () => {
    const { router } = await renderSwitch(false, '/search?query=the&type=movie&page=3');
    const entries = router.history.length;

    fireEvent.click(adultSwitch());

    // Одразу, не чекаючи нових результатів.
    expect(adultSwitch()).toBeChecked();

    await waitFor(() => {
        expect(router.state.location.search).toEqual({ query: 'the', type: 'movie', adult: true });
    });
    expect(router.history.length).toBe(entries + 1);
});

test('after the navigation the address decides again', async () => {
    // Адреса (проп) так і лишилася без adult — як після Back посеред завантаження.
    await renderSwitch(false, '/search?query=the');

    fireEvent.click(adultSwitch());
    expect(adultSwitch()).toBeChecked();

    await waitFor(() => {
        expect(adultSwitch()).not.toBeChecked();
    });
});
