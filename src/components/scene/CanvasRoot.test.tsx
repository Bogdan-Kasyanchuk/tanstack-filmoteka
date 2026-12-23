import { type GLProps, useFrame, useThree } from '@react-three/fiber';
import { CatchBoundary } from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import { type ReactNode, StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { type FakeResizeObserver, stubResizeObserver } from '../../../tests/unit/resizeObserver';

import CanvasRoot from './CanvasRoot';
import { SceneContext, type SceneContextValue, useScene } from './sceneContext';

// Поведінка `<Canvas>` з fiber, яку `CanvasRoot` мусить зберегти
// (polish-a11y-perf, D6). WebGL у jsdom немає — рендерер підроблений.

const scene: SceneContextValue = { frameloop: 'demand', reducedMotion: false, onReady: vi.fn(), onFail: vi.fn() };

let observers: FakeResizeObserver[];
let box: { width: number, height: number };
let gl: { render: ReturnType<typeof vi.fn>, setPixelRatio: () => void, setSize: ReturnType<typeof vi.fn>, dispose: ReturnType<typeof vi.fn>, forceContextLoss: () => void };
let createGl: ReturnType<typeof vi.fn>;

beforeEach(() => {
    observers = stubResizeObserver();
    box = { width: 600, height: 400 };
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => box.width);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => box.height);
    gl = { render: vi.fn(), setPixelRatio: vi.fn(), setSize: vi.fn(), dispose: vi.fn(), forceContextLoss: vi.fn() };
    createGl = vi.fn(() => gl);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

type Options = { children?: ReactNode, resizeDelay?: number, onCatch?: (error: unknown) => void };

function tree({ children, resizeDelay, onCatch }: Options = {}) {
    return (
        <CatchBoundary
            getResetKey={ () => 'test' }
            errorComponent={ () => <p>Flat</p> }
            onCatch={ onCatch }
        >
            <SceneContext value={ scene }>
                <CanvasRoot
                    gl={ createGl as unknown as GLProps }
                    frameloop="demand"
                    className="select-none"
                    resizeDelay={ resizeDelay }
                    data-testid="root"
                >
                    { children }
                </CanvasRoot>
            </SceneContext>
        </CatchBoundary>
    );
}

async function mount(options?: Options, strict = false) {
    let view!: ReturnType<typeof render>;

    await act(async () => {
        view = render(strict ? <StrictMode>{ tree(options) }</StrictMode> : tree(options));
    });

    return view;
}

async function resize(width: number, height: number) {
    box = { width, height };

    await act(async () => {
        for (const observer of observers) {
            observer.report();
        }
    });
}

describe('CanvasRoot', () => {
    test('the scene gets the untransformed size of its place', async () => {
        const sizes: number[][] = [];

        function Size() {
            const size = useThree(state => state.size);

            sizes.push([ size.width, size.height ]);

            return null;
        }

        await mount({ children: <Size /> });
        await resize(300, 200);

        expect(sizes[ 0 ]).toEqual([ 600, 400 ]);
        expect(sizes.at(-1)).toEqual([ 300, 200 ]);
        expect(createGl).toHaveBeenCalledTimes(1);
    });

    test('nothing is drawn until the place has a size', async () => {
        box = { width: 0, height: 0 };

        const Child = vi.fn(() => null);

        await mount({ children: <Child /> });

        expect(createGl).not.toHaveBeenCalled();
        expect(Child).not.toHaveBeenCalled();

        await resize(600, 400);

        expect(createGl).toHaveBeenCalledTimes(1);
        expect(Child).toHaveBeenCalled();
    });

    test('resizeDelay waits until the size settles', async () => {
        vi.useFakeTimers();
        await mount({ resizeDelay: 200 });
        gl.setSize.mockClear();

        await resize(500, 400);
        await act(async () => {
            vi.advanceTimersByTime(150);
        });
        await resize(400, 400);
        await act(async () => {
            vi.advanceTimersByTime(150);
        });

        expect(gl.setSize).not.toHaveBeenCalled();

        await act(async () => {
            vi.advanceTimersByTime(50);
        });

        expect(gl.setSize).toHaveBeenCalledTimes(1);
        expect(gl.setSize).toHaveBeenCalledWith(400, 400, expect.any(Boolean));
    });

    test('an error inside the scene reaches the boundary outside', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        vi.stubGlobal('reportError', vi.fn());

        const onCatch = vi.fn();

        function Broken(): ReactNode {
            throw new Error('no texture');
        }

        await mount({ children: <Broken />, onCatch });

        expect(await screen.findByText('Flat')).toBeInTheDocument();
        expect(onCatch.mock.calls[ 0 ]![ 0 ]).toEqual(new Error('no texture'));
    });

    test('no WebGL: the error reaches the boundary too', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createGl.mockImplementation(() => {
            throw new Error('no WebGL');
        });

        const onCatch = vi.fn();

        await mount({ onCatch });

        expect(await screen.findByText('Flat')).toBeInTheDocument();
        expect(onCatch.mock.calls[ 0 ]![ 0 ]).toEqual(new Error('no WebGL'));
    });

    test('pointer events are listened to on the div', async () => {
        let connected: unknown;

        function Probe() {
            const events = useThree(state => state.events);

            useFrame(() => undefined);
            connected = events.connected;

            return null;
        }

        await mount({ children: <Probe /> });

        expect(connected).toBe(screen.getByTestId('root'));
        expect(screen.getByTestId('root')).toHaveClass('select-none');
    });

    test('SceneContext is available inside the scene', async () => {
        const seen: SceneContextValue[] = [];

        function Probe() {
            seen.push(useScene());

            return null;
        }

        await mount({ children: <Probe /> });

        expect(seen.at(-1)).toBe(scene);
    });

    test('StrictMode does not release the context; unmounting does', async () => {
        const { unmount } = await mount({}, true);

        expect(createGl).toHaveBeenCalledTimes(1);
        expect(gl.dispose).not.toHaveBeenCalled();

        await act(async () => {
            unmount();
        });

        await vi.waitFor(() => {
            expect(gl.dispose).toHaveBeenCalledTimes(1);
        });
    });
});
