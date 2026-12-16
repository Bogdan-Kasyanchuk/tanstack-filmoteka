import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubResizeObserver } from '../../../tests/unit/resizeObserver';

import ExpandableText from './ExpandableText';

// spec ui-kit «Expandable text»; page-movie-tv-details, D8.

const TEXT = 'A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression.';

// jsdom не рахує розкладки: висоту вмісту й видиму висоту задає тест.
function stubHeights(heights: { scroll: number, client: number }) {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => heights.scroll);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => heights.client);
}

beforeEach(() => {
    stubResizeObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('ExpandableText', () => {
    test('long text is clamped and gets "Read more"', () => {
        stubHeights({ scroll: 300, client: 120 });
        render(<ExpandableText
            lines={ 5 }
            mdLines={ 9 }
        >{ TEXT }</ExpandableText>);

        const text = screen.getByText(TEXT);
        const button = screen.getByRole('button', { name: 'Read more' });

        expect(text).toHaveAttribute('data-expandable');
        expect(text).toHaveClass('line-clamp-5', 'md:line-clamp-9');
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveAttribute('aria-controls', text.id);
    });

    test('"Read more" shows the whole text, "Read less" clamps it back, focus stays', () => {
        stubHeights({ scroll: 300, client: 120 });
        render(<ExpandableText lines={ 5 }>{ TEXT }</ExpandableText>);

        const button = screen.getByRole('button', { name: 'Read more' });

        button.focus();
        fireEvent.click(button);

        expect(screen.getByText(TEXT)).not.toHaveClass('line-clamp-5');
        expect(button).toHaveAccessibleName('Read less');
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(button).toHaveFocus();

        fireEvent.click(button);

        expect(screen.getByText(TEXT)).toHaveClass('line-clamp-5');
        expect(button).toHaveAccessibleName('Read more');
        expect(button).toHaveFocus();
    });

    test('short text has no button', () => {
        stubHeights({ scroll: 48, client: 48 });
        render(<ExpandableText lines={ 5 }>{ TEXT }</ExpandableText>);

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    test('the button follows a resize', () => {
        const heights = { scroll: 48, client: 48 };
        const observers = stubResizeObserver();

        stubHeights(heights);
        render(<ExpandableText lines={ 6 }>{ TEXT }</ExpandableText>);
        expect(screen.queryByRole('button')).not.toBeInTheDocument();

        heights.scroll = 200;
        act(() => {
            observers.at(-1)!.report();
        });

        expect(screen.getByRole('button', { name: 'Read more' })).toBeInTheDocument();
    });

    // Без JS: кнопки немає, обрізання знімає `<noscript>`-стиль за атрибутом.
    test('server HTML has the full text and no button', () => {
        const html = renderToString(<ExpandableText lines={ 5 }>{ TEXT }</ExpandableText>);

        expect(html).toContain('data-expandable=""');
        expect(html).toContain(TEXT);
        expect(html).not.toContain('<button');
    });
});
