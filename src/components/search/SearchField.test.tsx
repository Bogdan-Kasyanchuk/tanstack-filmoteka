import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { type ComponentProps, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import SearchField from './SearchField';

// Поле пошуку сторінки й попапа (зміна search, D5; spec «Search works without
// JavaScript», «Search as you type»).

type Overrides = Partial<ComponentProps<typeof SearchField>>;

async function renderField(overrides: Overrides = {}, url = '/search') {
    const handlers = { onChange: vi.fn(), onSubmit: vi.fn(), onClear: vi.fn(), onBlur: vi.fn() };

    await renderAtUrl(
        <SearchField
            formId="search-form"
            value=""
            type="multi"
            hint={ false }
            { ...handlers }
            { ...overrides }
        />,
        url
    );

    return handlers;
}

function form() {
    return screen.getByRole<HTMLFormElement>('search');
}

function field() {
    return screen.getByRole('textbox', { name: 'Search movies, TV shows and people' });
}

describe('SearchField', () => {
    test('a GET form to the search page with the query', async () => {
        await renderField({ value: 'the' });

        expect(form()).toHaveAttribute('action', '/search');
        expect(form()).toHaveAttribute('method', 'get');
        expect(form()).toHaveAttribute('id', 'search-form');
        expect([ ...new FormData(form()) ]).toEqual([ [ 'query', 'the' ] ]);
    });

    test('the form keeps the language and the type', async () => {
        await renderField({ value: 'the', type: 'movie' }, '/uk/search');

        expect(form()).toHaveAttribute('action', '/uk/search');
        expect(Object.fromEntries(new FormData(form()))).toEqual({ query: 'the', type: 'movie' });
        expect(screen.getByRole('textbox', { name: 'Пошук фільмів, телешоу та людей' })).toHaveValue('the');
    });

    test('typing and Enter go to the owner, the browser does not submit', async () => {
        const handlers = await renderField();

        fireEvent.change(field(), { target: { value: 'the' } });
        expect(handlers.onChange).toHaveBeenCalledExactlyOnceWith('the');

        const submit = createEvent.submit(form());

        fireEvent(form(), submit);
        expect(handlers.onSubmit).toHaveBeenCalledTimes(1);
        expect(submit.defaultPrevented).toBe(true);
    });

    test('"Clear search" is there only when there is something to clear', async () => {
        await renderField();

        expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    });

    // Натиск миші не забирає фокус із поля (D4): інакше blur встиг би
    // відправити запит, який зараз стирають.
    test('"Clear search" clears and leaves the focus in the field', async () => {
        const onClear = vi.fn();

        function Owner() {
            const [ value, setValue ] = useState('the');

            return (
                <SearchField
                    formId="search-form"
                    value={ value }
                    type="multi"
                    hint={ false }
                    onChange={ setValue }
                    onSubmit={ vi.fn() }
                    onClear={
                        () => {
                            onClear();
                            setValue('');
                        }
                    }
                />
            );
        }

        await renderAtUrl(<Owner />, '/search');

        const button = screen.getByRole('button', { name: 'Clear search' });

        expect(fireEvent.mouseDown(button)).toBe(false);
        fireEvent.click(button);

        expect(onClear).toHaveBeenCalledTimes(1);
        expect(field()).toHaveValue('');
        expect(field()).toHaveFocus();
        expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    });

    test('the hint describes the field', async () => {
        await renderField({ value: 'th', hint: true });

        expect(screen.getByText('Type at least 3 characters')).toBeInTheDocument();
        expect(field()).toHaveAccessibleDescription('Type at least 3 characters');
    });

    test('no hint — no description', async () => {
        await renderField({ value: 'the' });

        expect(screen.queryByText('Type at least 3 characters')).toBeNull();
        expect(field()).not.toHaveAttribute('aria-describedby');
    });

    // Повільний JS: React лишає набраний текст у полі, але події про нього не дає.
    test('a text typed before hydration reaches the owner', () => {
        const onChange = vi.fn();
        const ui = (
            <SearchField
                formId="search-form"
                value=""
                type="multi"
                hint={ false }
                onChange={ onChange }
                onSubmit={ vi.fn() }
                onClear={ vi.fn() }
            />
        );
        const container = document.body.appendChild(document.createElement('div'));

        container.innerHTML = renderToString(ui);
        container.querySelector('input')!.value = 'the';
        act(() => {
            render(ui, { container, hydrate: true });
        });

        expect(onChange).toHaveBeenCalledExactlyOnceWith('the');
    });
});
