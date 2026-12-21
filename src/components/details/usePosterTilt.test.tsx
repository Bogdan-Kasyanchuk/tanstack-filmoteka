import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@/lib/hooks/useReducedMotion';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import { TOUCH_QUERY, usePosterTilt } from './usePosterTilt';

function Poster() {
    const ref = useRef<HTMLDivElement>(null);

    usePosterTilt(ref);

    return (
        <div
            ref={ ref }
            data-testid="poster"
        />
    );
}

function Hero() {
    return (
        <section
            data-testid="hero"
            data-tilt-area
        >
            <h1>Fight Club</h1>
            <Poster />
        </section>
    );
}

const poster = () => screen.getByTestId('poster');
const hero = () => screen.getByTestId('hero');

function vars(element = poster()) {
    return [ '--tilt-x', '--tilt-y', '--sway' ].map(name => element.style.getPropertyValue(name));
}

const RESTING = [ '', '', '' ];

let media: ReturnType<typeof stubMatchMedia>;
let observers: ReturnType<typeof stubIntersectionObserver>;

beforeEach(() => {
    media = stubMatchMedia();
    observers = stubIntersectionObserver();
    // Постер 200 × 300 з центром у (200, 250); jsdom розкладки не рахує.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 300));
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('cursor', () => {
    test('anywhere in the hero turns the poster towards it and stops the sway', () => {
        render(<Hero />);

        expect(vars()).toEqual(RESTING);

        fireEvent.pointerMove(screen.getByRole('heading'), { pointerType: 'mouse', clientX: 350, clientY: 325 });

        expect(vars()).toEqual([ '-1.50deg', '8.00deg', '0' ]);
    });

    test('leaving the hero brings the sway back', () => {
        render(<Hero />);
        fireEvent.pointerMove(hero(), { pointerType: 'mouse', clientX: 350, clientY: 325 });

        expect(vars()).not.toEqual(RESTING);

        fireEvent.pointerLeave(hero(), { pointerType: 'mouse' });

        expect(vars()).toEqual(RESTING);
    });

    test('a finger is not a cursor', () => {
        render(<Hero />);
        fireEvent.pointerMove(hero(), { pointerType: 'touch', clientX: 350, clientY: 325 });

        expect(vars()).toEqual(RESTING);
    });

    test('without a tilt area the poster itself is the area', () => {
        render(<Poster />);
        fireEvent.pointerMove(poster(), { pointerType: 'mouse', clientX: 350, clientY: 250 });

        expect(vars()[ 1 ]).toBe('8.00deg');
    });

    test('reduced motion: the poster stands still, also when switched on halfway', () => {
        render(<Hero />);
        fireEvent.pointerMove(hero(), { pointerType: 'mouse', clientX: 350, clientY: 325 });

        expect(vars()).not.toEqual(RESTING);

        act(() => {
            media.set(REDUCED_MOTION_QUERY, true);
        });

        expect(vars()).toEqual(RESTING);

        fireEvent.pointerMove(hero(), { pointerType: 'mouse', clientX: 50, clientY: 325 });

        expect(vars()).toEqual(RESTING);
    });

    test('unmount removes the handlers and the variables', () => {
        const { rerender } = render(<Hero />);
        const area = hero();
        const element = poster();

        fireEvent.pointerMove(area, { pointerType: 'mouse', clientX: 350, clientY: 325 });

        expect(vars(element)).not.toEqual(RESTING);

        rerender(<div />);

        expect(vars(element)).toEqual(RESTING);

        fireEvent.pointerMove(area, { pointerType: 'mouse', clientX: 350, clientY: 325 });

        expect(vars(element)).toEqual(RESTING);
    });
});

// Телефон: миші немає, датчик є. Проміс доступу завершується в `act`.
async function renderOnPhone(requestPermission?: () => Promise<string>, touch = true) {
    vi.useFakeTimers();
    vi.stubGlobal('DeviceOrientationEvent', class {
        static requestPermission = requestPermission;
    });
    media.set(TOUCH_QUERY, touch);

    const result = render(<Hero />);

    await settle();

    return result;
}

async function settle() {
    await act(async () => {
        await Promise.resolve();
    });
}

function lean(beta: number | null, gamma: number | null) {
    act(() => {
        window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma }));
    });
}

function wait(ms: number) {
    act(() => {
        vi.advanceTimersByTime(ms);
    });
}

function rotateScreen(angle: number) {
    vi.stubGlobal('screen', { orientation: { angle } });
}

const tiltY = () => vars()[ 1 ];

describe('device tilt', () => {
    test('counts from the position the device was held in', async () => {
        await renderOnPhone();
        lean(45, 0);

        expect(vars()).toEqual(RESTING);

        // Лівий край донизу — постер ліворуч, половина межі.
        lean(45, -14.5);

        expect(parseFloat(tiltY()!)).toBeLessThan(-7);
        expect(vars()[ 2 ]).toBe('0');
    });

    test('raising the far edge turns the poster down', async () => {
        await renderOnPhone();
        lean(45, 0);
        lean(55, 0);

        expect(vars()).toEqual([ '-3.00deg', '0.00deg', '0' ]);
    });

    test('a tremble under 2° does nothing', async () => {
        await renderOnPhone();
        lean(0, 0);
        lean(0, 1.9);

        expect(vars()).toEqual(RESTING);

        lean(0, 2.1);

        expect(vars()).not.toEqual(RESTING);
    });

    test('3 s without movement — the sway is back, and the next tilt counts from here', async () => {
        await renderOnPhone();
        lean(0, 0);
        lean(0, 10);
        wait(2900);
        // Тремтіння руки спокою не скасовує.
        lean(0, 10.5);

        expect(tiltY()).toBe('8.40deg');

        wait(200);

        expect(vars()).toEqual(RESTING);

        lean(0, 10);

        expect(vars()).toEqual(RESTING);

        lean(0, 0);

        expect(tiltY()).toBe('-8.00deg');
    });

    test('movement keeps the tilt alive', async () => {
        await renderOnPhone();
        lean(0, 0);
        lean(0, 5);
        wait(2000);
        lean(0, 10);
        wait(2000);

        expect(tiltY()).toBe('8.00deg');
    });

    test('turning the screen starts from a new neutral position', async () => {
        rotateScreen(0);
        await renderOnPhone();
        lean(0, 0);
        lean(0, 10);
        rotateScreen(90);
        lean(10, 0);

        expect(vars()).toEqual(RESTING);

        // Правий для користувача край донизу — праворуч.
        lean(20, 0);

        expect(tiltY()).toBe('8.00deg');
    });

    test('empty readings are skipped', async () => {
        await renderOnPhone();
        lean(null, null);
        lean(0, 0);
        lean(null, 10);

        expect(vars()).toEqual(RESTING);
    });

    test('off the screen the sensor is not listened to', async () => {
        await renderOnPhone();
        lean(0, 0);
        lean(0, 10);
        act(() => {
            observers.at(-1)?.report(poster(), false);
        });

        expect(vars()).toEqual(RESTING);

        lean(0, 0);
        lean(0, 10);

        expect(vars()).toEqual(RESTING);

        act(() => {
            observers.at(-1)?.report(poster(), true);
        });
        await settle();
        lean(0, 0);
        lean(0, 10);

        expect(tiltY()).toBe('8.00deg');
    });

    test('with a mouse the sensor is not listened to', async () => {
        await renderOnPhone(undefined, false);
        lean(0, 0);
        lean(0, 10);

        expect(vars()).toEqual(RESTING);
    });

    test('unmount stops listening, also while the access is pending', async () => {
        const { unmount } = await renderOnPhone();
        const element = poster();

        lean(0, 0);
        lean(0, 10);
        unmount();
        lean(0, 0);
        lean(0, 10);

        expect(vars(element)).toEqual(RESTING);
        expect(vi.getTimerCount()).toBe(0);

        const next = render(<Hero />);
        const nextElement = poster();

        next.unmount();
        await settle();
        lean(0, 0);
        lean(0, 10);

        expect(vars(nextElement)).toEqual(RESTING);
    });
});

// iOS: без дотику рішення немає — проміс відхиляється, на екрані нічого.
const noGesture = () => Promise.reject(new DOMException('gesture', 'NotAllowedError'));

function tilts() {
    lean(0, 0);
    lean(0, 10);

    return tiltY() !== '';
}

async function tap() {
    fireEvent.click(poster());
    await settle();
}

describe('permission on iOS', () => {
    test('a tap on the poster asks, and after «allow» the poster tilts', async () => {
        const requestPermission = vi.fn(noGesture);

        await renderOnPhone(requestPermission);

        expect(tilts()).toBe(false);

        requestPermission.mockImplementation(() => Promise.resolve('granted') as Promise<never>);
        await tap();

        expect(requestPermission).toHaveBeenCalledTimes(2);
        expect(tilts()).toBe(true);
    });

    test('a refusal is not asked about again', async () => {
        const requestPermission = vi.fn(noGesture);

        await renderOnPhone(requestPermission);
        requestPermission.mockImplementation(() => Promise.resolve('denied') as Promise<never>);
        await tap();
        await tap();

        expect(requestPermission).toHaveBeenCalledTimes(2);
        expect(tilts()).toBe(false);
    });

    test('refused earlier: the tap asks nothing', async () => {
        const requestPermission = vi.fn(() => Promise.resolve('denied'));

        await renderOnPhone(requestPermission);
        await tap();

        expect(requestPermission).toHaveBeenCalledOnce();
    });

    test('allowed earlier: no tap is needed', async () => {
        await renderOnPhone(() => Promise.resolve('granted'));

        expect(tilts()).toBe(true);
    });

    test('unmounted before the answer: nothing is listened to', async () => {
        const requestPermission = vi.fn(noGesture);
        const { unmount } = await renderOnPhone(requestPermission);
        const element = poster();

        requestPermission.mockImplementation(() => Promise.resolve('granted') as Promise<never>);
        fireEvent.click(element);
        unmount();
        await settle();
        lean(0, 0);
        lean(0, 10);

        expect(vars(element)).toEqual(RESTING);
    });

    test('reduced motion: no request at all', async () => {
        const requestPermission = vi.fn(noGesture);

        media.set(REDUCED_MOTION_QUERY, true);
        await renderOnPhone(requestPermission);
        await tap();

        expect(requestPermission).not.toHaveBeenCalled();
    });
});
