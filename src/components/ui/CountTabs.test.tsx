import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import CountTabs from './CountTabs';

// Таби попапа пошуку (зміна search, D7; spec search «Search preview in the popup»).

const OPTIONS = [
    { value: 'multi', label: 'All', count: '10,000+' },
    { value: 'movie', label: 'Movies', count: '250' },
    { value: 'person', label: 'People', count: '0', disabled: true }
];

function renderTabs(options: { value: string, label: string, count?: string, disabled?: boolean }[] = OPTIONS) {
    const onSelect = vi.fn();

    render(
        <CountTabs
            label="Type"
            value="multi"
            options={ options }
            onSelect={ onSelect }
        />
    );

    return onSelect;
}

describe('CountTabs', () => {
    test('a named group of buttons, the current one is pressed', () => {
        renderTabs();

        expect(screen.getByRole('group', { name: 'Type' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'All 10,000+' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Movies 250' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('without a count — only the label', () => {
        renderTabs([ { value: 'multi', label: 'All' } ]);

        expect(screen.getByRole('button', { name: 'All' })).toHaveTextContent(/^All$/);
    });

    test('a click reports the value', () => {
        const onSelect = renderTabs();

        fireEvent.click(screen.getByRole('button', { name: 'Movies 250' }));

        expect(onSelect).toHaveBeenCalledExactlyOnceWith('movie');
    });

    test('a type with nothing found is disabled', () => {
        const onSelect = renderTabs();
        const people = screen.getByRole('button', { name: 'People 0' });

        expect(people).toBeDisabled();
        fireEvent.click(people);
        expect(onSelect).not.toHaveBeenCalled();
    });
});
