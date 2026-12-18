import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import type { Fact } from './detailsFacts';
import TextWithFacts from './TextWithFacts';

// Спільний розклад Overview і Biography (page-person, D3).

const FACTS: Fact[] = [
    { key: 'birthday', label: 'Birthday', value: 'April 2, 1977' },
    { key: 'place', label: 'Place of birth', value: 'Heidelberg', wide: true }
];

beforeEach(() => {
    stubResizeObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function render(text: string | null, facts: Fact[]) {
    return renderAtUrl(<TextWithFacts
        title="Biography"
        text={ text }
        facts={ facts }
    />, '/people/17288');
}

describe('TextWithFacts', () => {
    test('the title, the clamped text and the facts', async () => {
        await render('Born in Heidelberg.', FACTS);

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Biography');
        expect(screen.getByText('Born in Heidelberg.')).toHaveClass('line-clamp-5', 'md:line-clamp-9');
        expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual([ 'Birthday', 'Place of birth' ]);
    });

    // Розгорнутий текст буває вдвічі вищий за факти: панель лишається за вмістом.
    test('the facts panel does not stretch to the height of the text', async () => {
        const { container } = await render('Born in Heidelberg.', FACTS);

        expect(container.querySelector('section')).toHaveClass('items-start');
    });

    test('a wide fact takes both columns', async () => {
        await render(null, FACTS);

        expect(screen.getByText('Birthday').parentElement).not.toHaveClass('col-span-2');
        expect(screen.getByText('Place of birth').parentElement).toHaveClass('col-span-2');
    });

    test('no text — only the facts; no facts — only the text', async () => {
        const { unmount } = await render(null, FACTS);

        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.getAllByRole('term')).toHaveLength(2);
        unmount();

        await render('Born in Heidelberg.', []);

        expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
        expect(screen.queryByRole('term')).toBeNull();
    });

    test('neither — no section', async () => {
        const { container } = await render(null, []);

        expect(container.querySelector('section')).toBeNull();
    });
});
