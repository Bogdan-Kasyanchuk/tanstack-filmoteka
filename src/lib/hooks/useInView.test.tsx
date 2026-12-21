import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';

import { useInView } from './useInView';

function Probe(props: { options?: Parameters<typeof useInView>[ 1 ] }) {
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, props.options);

    return (
        <div
            ref={ ref }
            data-testid="target"
        >
            { String(inView) }
        </div>
    );
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('useInView', () => {
    // До першої відповіді спостерігача елемент вважається видимим: hero стоїть
    // угорі сторінки, і автопрокрутка не має чекати на браузер.
    test('in view until the observer says otherwise', () => {
        const observers = stubIntersectionObserver();

        render(<Probe />);

        expect(screen.getByTestId('target')).toHaveTextContent('true');
        expect(observers).toHaveLength(1);
        expect(observers[ 0 ]?.options?.threshold).toBe(0);
        expect(observers[ 0 ]?.targets.has(screen.getByTestId('target'))).toBe(true);
    });

    // Сцена не має вантажити код, доки браузер не сказав, що місце поруч
    // (r3f-foundation, D2).
    test('initial: false — not in view until the observer says so', () => {
        const observers = stubIntersectionObserver();

        render(<Probe options={ { initial: false } } />);

        const target = screen.getByTestId('target');

        expect(target).toHaveTextContent('false');

        act(() => {
            observers[ 0 ]?.report(target, true);
        });

        expect(target).toHaveTextContent('true');
    });

    test('follows the element leaving and entering the viewport', () => {
        const observers = stubIntersectionObserver();

        render(<Probe />);

        const target = screen.getByTestId('target');

        act(() => {
            observers[ 0 ]?.report(target, false);
        });

        expect(target).toHaveTextContent('false');

        act(() => {
            observers[ 0 ]?.report(target, true);
        });

        expect(target).toHaveTextContent('true');
    });

    test('threshold and rootMargin: a partly visible element is not in view', () => {
        const observers = stubIntersectionObserver();

        render(<Probe options={ { threshold: 0.95, rootMargin: '-60px 0px 0px 0px' } } />);

        const target = screen.getByTestId('target');

        expect(observers[ 0 ]?.options).toEqual({ threshold: 0.95, rootMargin: '-60px 0px 0px 0px' });

        act(() => {
            observers[ 0 ]?.report(target, true, 0.9);
        });

        expect(target).toHaveTextContent('false');

        act(() => {
            observers[ 0 ]?.report(target, true, 0.991);
        });

        expect(target).toHaveTextContent('true');
    });

    test('disconnects on unmount', () => {
        const observers = stubIntersectionObserver();
        const { unmount } = render(<Probe />);

        unmount();

        expect(observers[ 0 ]?.disconnected).toBe(true);
    });
});
