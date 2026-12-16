import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubResizeObserver } from '../../../tests/unit/resizeObserver';

import { FIT_LINES_VAR, useFitLines } from './useFitLines';

type Box = { client: number, scroll: number, parent: number };

// jsdom не рахує розкладки: висоти тексту й обгортки задає тест.
const box: Box = { client: 0, scroll: 0, parent: 0 };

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

// `min-height` тримає обгортка, а не сам текст.
function minHeight(container: HTMLElement) {
    return (container.firstElementChild as HTMLElement).style.minHeight;
}

function textMinHeight(container: HTMLElement) {
    return container.querySelector('p')!.style.minHeight;
}

function lines(container: HTMLElement) {
    return container.querySelector('p')!.style.getPropertyValue(FIT_LINES_VAR);
}

let observers: ReturnType<typeof stubResizeObserver>;

beforeEach(() => {
    observers = stubResizeObserver();
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.tagName === 'P' ? box.client : box.parent;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => box.scroll);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('useFitLines', () => {
    test('text cut to 3 of 5 lines gets 3 in the variable', () => {
        Object.assign(box, { client: 60, scroll: 100, parent: 72 });

        const { container } = render(<Text content="Long overview" />);

        expect(lines(container)).toBe('3');
    });

    // Залишок під текстом (72 − 60) лишається там, де його поклав CSS.
    test('cut text keeps the height CSS gave its parent', () => {
        Object.assign(box, { client: 60, scroll: 100, parent: 72 });

        const { container } = render(<Text content="Long overview" />);

        expect(minHeight(container)).toBe('72px');
        // Текст — рівно N рядків: вищий показав би верх наступного рядка.
        expect(textMinHeight(container)).toBe('');
    });

    test('text that fits gets no variable and no min-height', () => {
        Object.assign(box, { client: 100, scroll: 100, parent: 100 });

        const { container } = render(<Text content="Short overview" />);

        expect(lines(container)).toBe('');
        expect(minHeight(container)).toBe('');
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
        expect(minHeight(container)).toBe('');
    });

    test('fonts loaded — measures again', () => {
        Object.assign(box, { client: 60, scroll: 100, parent: 72 });

        const fonts = new EventTarget();

        Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });

        try {
            const { container } = render(<Text content="Long overview" />);

            expect(lines(container)).toBe('3');

            Object.assign(box, { client: 80, parent: 90 });
            fonts.dispatchEvent(new Event('loadingdone'));

            expect(lines(container)).toBe('4');
            expect(minHeight(container)).toBe('90px');
        } finally {
            Reflect.deleteProperty(document, 'fonts');
        }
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
