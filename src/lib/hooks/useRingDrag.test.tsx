import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useRingDrag } from './useRingDrag';

// spec person-page «Photo ring swipe», home-page «Hero ring gestures»;
// gallery-viewer-and-crew, D5; 3d-home-poster-ring, D7. jsdom не захоплює
// вказівник — захоплення тут підставне, а ширину кроку дає сам тест.

const WIDTH = 160;
const capture = vi.fn();

beforeEach(() => {
    capture.mockClear();
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: capture });
});

afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture;
});

type SceneProps = {
    stepWidth: (stage: HTMLElement) => number,
    onMove: (delta: number) => void,
    onDragChange: (dragging: boolean) => void,
    onClick: () => void
};

function Scene(props: SceneProps) {
    const drag = useRingDrag({
        stepWidth: props.stepWidth,
        onMove: props.onMove,
        onDragChange: props.onDragChange
    });

    return (
        <div
            data-testid="scene"
            data-offset={ drag.offset }
            data-dragging={ drag.dragging }
            { ...drag.handlers }
        >
            <button
                type="button"
                onClick={ props.onClick }
            >
                Photo
            </button>
        </div>
    );
}

function setup(width = WIDTH) {
    const stepWidth = vi.fn(() => width);
    const onMove = vi.fn();
    const onDragChange = vi.fn();
    const onClick = vi.fn();

    const { unmount } = render(<Scene
        stepWidth={ stepWidth }
        onMove={ onMove }
        onDragChange={ onDragChange }
        onClick={ onClick }
    />);

    const scene = screen.getByTestId('scene');
    const photo = screen.getByRole('button');
    const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };

    return {
        stepWidth,
        onMove,
        onDragChange,
        onClick,
        unmount,
        scene,
        photo,
        down: (x: number, init = {}) => fireEvent.pointerDown(photo, { ...pointer, clientX: x, ...init }),
        move: (x: number, init = {}) => fireEvent.pointerMove(photo, { ...pointer, button: -1, clientX: x, ...init }),
        up: (x: number) => fireEvent.pointerUp(photo, { ...pointer, buttons: 0, clientX: x }),
        click: (detail = 1) => fireEvent.click(photo, { detail }),
        // Скільки фото прогорнуто загалом.
        moved: () => onMove.mock.calls.reduce((sum, [ delta ]) => sum + Number(delta), 0),
        offset: () => Number(scene.dataset.offset),
        dragging: () => scene.dataset.dragging === 'true'
    };
}

describe('useRingDrag', () => {
    test('up to 8 px is a click, not a drag', () => {
        const ring = setup();

        ring.down(300);
        ring.move(292);

        expect(ring.dragging()).toBe(false);
        expect(ring.offset()).toBe(0);
        expect(capture).not.toHaveBeenCalled();

        ring.up(292);
        ring.click();

        expect(ring.onClick).toHaveBeenCalledTimes(1);
        expect(ring.onMove).not.toHaveBeenCalled();
    });

    test('past the threshold the ring follows the pointer and holds it', () => {
        const ring = setup();

        ring.down(300);
        ring.move(300 - WIDTH / 4);

        expect(ring.dragging()).toBe(true);
        expect(ring.offset()).toBeCloseTo(0.25);
        expect(capture).toHaveBeenCalledExactlyOnceWith(1);
        expect(ring.onMove).not.toHaveBeenCalled();
    });

    test('left by a photo — the next one, right — the previous one', () => {
        const ring = setup();

        ring.down(300);
        ring.move(300 - WIDTH);

        expect(ring.onMove).toHaveBeenCalledExactlyOnceWith(1);
        expect(ring.offset()).toBeCloseTo(0);

        ring.up(300 - WIDTH);
        ring.down(300);
        ring.move(300 + WIDTH);

        expect(ring.onMove).toHaveBeenLastCalledWith(-1);
    });

    test('several photos in one drag, and back again', () => {
        const ring = setup();

        ring.down(600);
        ring.move(600 - WIDTH);
        ring.move(600 - 2.6 * WIDTH);

        expect(ring.moved()).toBe(3);
        expect(ring.offset()).toBeCloseTo(-0.4);

        ring.move(600);

        expect(ring.moved()).toBe(0);
        expect(ring.offset()).toBeCloseTo(0);
    });

    test('less than half a photo moves nothing and snaps back', () => {
        const ring = setup();

        ring.down(300);
        ring.move(300 - 0.4 * WIDTH);
        ring.up(300 - 0.4 * WIDTH);

        expect(ring.onMove).not.toHaveBeenCalled();
        expect(ring.offset()).toBe(0);
        expect(ring.dragging()).toBe(false);
    });

    // Вертикальний жест забирає браузер і шле `pointercancel`.
    test('pointercancel is a release', () => {
        const ring = setup();

        ring.down(300);
        ring.move(280);
        fireEvent.pointerCancel(ring.photo, { pointerId: 1, isPrimary: true });

        expect(ring.dragging()).toBe(false);
        expect(ring.offset()).toBe(0);

        ring.move(100);
        expect(ring.dragging()).toBe(false);
    });

    test('the button released outside the ring: the next move does not drag', () => {
        const ring = setup();

        ring.down(300);
        ring.move(200, { buttons: 0 });

        expect(ring.dragging()).toBe(false);
        expect(ring.onMove).not.toHaveBeenCalled();
    });

    test.each([
        [ 'the second finger', { pointerId: 2, isPrimary: false } ],
        [ 'the right button', { button: 2, buttons: 2 } ]
    ])('%s is ignored', (_, init) => {
        const ring = setup();

        ring.down(300, init);
        ring.move(100, init);

        expect(ring.dragging()).toBe(false);
        expect(ring.onMove).not.toHaveBeenCalled();
    });

    test('the click that ends a drag is swallowed, the next one is not', () => {
        const ring = setup();

        ring.down(300);
        ring.move(200);
        ring.up(200);
        ring.click();

        expect(ring.onClick).not.toHaveBeenCalled();

        ring.down(300);
        ring.up(300);
        ring.click();

        expect(ring.onClick).toHaveBeenCalledTimes(1);
    });

    // Після свайпу пальцем `click` не приходить, тож прапорець лишається.
    test('a keyboard click after a drag works', () => {
        const ring = setup();

        ring.down(300);
        ring.move(200);
        ring.up(200);
        ring.click(0);

        expect(ring.onClick).toHaveBeenCalledTimes(1);
    });

    test('the step width is measured on the stage', () => {
        const ring = setup();

        ring.down(300);

        expect(ring.stepWidth).toHaveBeenCalledExactlyOnceWith(ring.scene);
    });

    test('an unknown step width: nothing to drag', () => {
        const ring = setup(0);

        ring.down(300);
        ring.move(100);

        expect(ring.dragging()).toBe(false);
        expect(ring.onMove).not.toHaveBeenCalled();
    });

    // Поки кільце тримають, автопрокрутка hero стоїть (3d-home-poster-ring, D8).
    describe('onDragChange', () => {
        test('silent up to the threshold, true past it — once per drag', () => {
            const ring = setup();

            ring.down(300);
            ring.move(292);

            expect(ring.onDragChange).not.toHaveBeenCalled();

            ring.move(280);
            ring.move(200);
            ring.move(100);

            expect(ring.onDragChange).toHaveBeenCalledExactlyOnceWith(true);
        });

        test.each([
            [ 'a release', (ring: ReturnType<typeof setup>) => {
                ring.up(200);
            } ],
            [ 'pointercancel', (ring: ReturnType<typeof setup>) => {
                fireEvent.pointerCancel(ring.photo, { pointerId: 1, isPrimary: true });
            } ],
            // Сцена може впасти посеред жесту.
            [ 'unmounting', (ring: ReturnType<typeof setup>) => {
                ring.unmount();
            } ]
        ])('false on %s', (_, end) => {
            const ring = setup();

            ring.down(300);
            ring.move(200);
            end(ring);

            expect(ring.onDragChange.mock.calls).toEqual([ [ true ], [ false ] ]);
        });

        test('unmounting without a drag says nothing', () => {
            const ring = setup();

            ring.unmount();

            expect(ring.onDragChange).not.toHaveBeenCalled();
        });
    });

    test('the browser does not drag the picture away', () => {
        const ring = setup();
        const event = createEvent.dragStart(ring.photo);

        fireEvent(ring.photo, event);

        expect(event.defaultPrevented).toBe(true);
    });
});
