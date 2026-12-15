import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubResizeObserver } from '../../../tests/unit/resizeObserver';

import { FIT_LINES_VAR, useFitLines } from './useFitLines';

type Box = { client: number, scroll: number };

// jsdom не рахує розкладки: висоти тексту задає тест.
const box: Box = { client: 0, scroll: 0 };

function Text(props: { content: string }) {
    const ref = useRef<HTMLParagraphElement>(null);

    useFitLines(ref, props.content);

    return (
        <div>
            <p
                ref={ ref }
                style={ { lineHeight: '20px' } }
            >
                { props.content }
            </p>
        </div>
    );
}

function lines(container: HTMLElement) {
    return container.querySelector('p')!.style.getPropertyValue(FIT_LINES_VAR);
}

let observers: ReturnType<typeof stubResizeObserver>;

beforeEach(() => {
    observers = stubResizeObserver();
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => box.client);
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => box.scroll);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('useFitLines', () => {
    test('text cut to 3 of 5 lines gets 3 in the variable', () => {
        Object.assign(box, { client: 60, scroll: 100 });

        const { container } = render(<Text content="Long overview" />);

        expect(lines(container)).toBe('3');
    });

    test('text that fits gets no variable', () => {
        Object.assign(box, { client: 100, scroll: 100 });

        const { container } = render(<Text content="Short overview" />);

        expect(lines(container)).toBe('');
    });

    test('no room at all gets no variable: CSS hides the text', () => {
        Object.assign(box, { client: 0, scroll: 100 });

        const { container } = render(<Text content="Long overview" />);

        expect(lines(container)).toBe('');
    });

    test('a resize of the parent measures again, and growing room drops the variable', () => {
        Object.assign(box, { client: 60, scroll: 100 });

        const { container } = render(<Text content="Long overview" />);

        expect(observers.at(-1)?.targets.has(container.firstElementChild!)).toBe(true);

        Object.assign(box, { client: 100 });
        observers.at(-1)?.report();

        expect(lines(container)).toBe('');
    });

    test('new text measures again', () => {
        Object.assign(box, { client: 100, scroll: 100 });

        const { container, rerender } = render(<Text content="Short overview" />);

        Object.assign(box, { client: 40, scroll: 160 });
        rerender(<Text content="Another, much longer overview" />);

        expect(lines(container)).toBe('2');
    });

    test('unmount disconnects the observer', () => {
        const { unmount } = render(<Text content="Overview" />);

        unmount();

        expect(observers.at(-1)?.disconnected).toBe(true);
    });
});
