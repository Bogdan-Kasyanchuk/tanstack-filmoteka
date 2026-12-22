import { act, render, screen } from '@testing-library/react';
import { type ComponentType, Suspense, lazy, useEffect } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@/lib/hooks/useReducedMotion';

import { type FakeIntersectionObserver, stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import Scene from './Scene';
import { type SceneContextValue, useScene } from './sceneContext';
import { sceneSupport } from './sceneSupport';

// spec scene-3d (r3f-foundation, D1, D2, D5). Сцена тут підроблена: лінива, як
// справжня, але без three.js — сама каже «готово», «відмова» або кидає помилку.
vi.mock('./sceneSupport', () => ({ sceneSupport: vi.fn() }));

let observers: FakeIntersectionObserver[];
let media: ReturnType<typeof stubMatchMedia>;
// Останнє, що обгортка передала сцені.
let scene: SceneContextValue;

function FakeScene() {
    const value = useScene();

    useEffect(() => {
        scene = value;
    });

    return <canvas data-testid="canvas" />;
}

function lazyScene(load: () => Promise<{ default: ComponentType }> = async () => ({ default: FakeScene })) {
    const loader = vi.fn(load);

    return { Lazy: lazy(loader), loader };
}

function renderScene(Lazy: ComponentType, still?: boolean) {
    return render(
        <Scene
            fallback={ <p>Flat</p> }
            still={ still }
        >
            <Lazy />
        </Scene>
    );
}

const flat = () => screen.getByText('Flat');
const canvas = () => screen.queryByTestId('canvas');

// Спостерігачів два: «поруч з екраном» (із запасом) і «на екрані».
async function report(place: 'near' | 'onScreen', isIntersecting: boolean) {
    await act(async () => {
        for (const observer of observers) {
            if (Boolean(observer.options?.rootMargin) === (place === 'near')) {
                observer.targets.forEach(target => {
                    observer.report(target, isIntersecting);
                });
            }
        }
    });
}

async function showScene() {
    await report('near', true);
    await report('onScreen', true);
}

async function sceneSays(what: 'onReady' | 'onFail') {
    await act(async () => {
        scene[ what ]();
    });
}

beforeEach(() => {
    observers = stubIntersectionObserver();
    media = stubMatchMedia();
    vi.mocked(sceneSupport).mockReset().mockReturnValue('ok');
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('flat version first', () => {
    test('the server renders only the flat version', () => {
        const { Lazy, loader } = lazyScene();
        const html = renderToString(
            <Suspense>
                <Scene fallback={ <p>Flat</p> }>
                    <Lazy />
                </Scene>
            </Suspense>
        );

        expect(html).toContain('<p>Flat</p>');
        expect(html).not.toContain('canvas');
        expect(html).not.toContain('aria-hidden');
        expect(loader).not.toHaveBeenCalled();
    });

    test('stays visible until the scene has drawn its first frame', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await showScene();

        expect(canvas()).toBeInTheDocument();
        expect(canvas()!.closest('.opacity-0')).not.toBeNull();
        expect(flat().closest('.invisible')).toBeNull();

        await sceneSays('onReady');

        expect(canvas()!.closest('.opacity-0')).toBeNull();
        expect(flat().closest('.invisible')).not.toBeNull();
    });

    test('the canvas is hidden from assistive technology', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await showScene();

        expect(canvas()!.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(flat().closest('[aria-hidden="true"]')).toBeNull();
    });
});

describe('pointer', () => {
    // Невидиме полотно не ловить кліків, що належать плоскій версії під ним.
    test('the canvas takes no pointer until its first frame', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await showScene();

        expect(canvas()!.closest('[inert]')).not.toBeNull();
        expect(flat().closest('[inert]')).toBeNull();

        await sceneSays('onReady');

        expect(canvas()!.closest('[inert]')).toBeNull();
    });
});

describe('3D code loads on demand', () => {
    test('not before the page has loaded', async () => {
        const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
        const { Lazy, loader } = lazyScene();

        renderScene(Lazy);
        await showScene();

        expect(loader).not.toHaveBeenCalled();
        // Пробний контекст WebGL теж не заважає завантаженню сторінки.
        expect(sceneSupport).not.toHaveBeenCalled();

        readyState.mockReturnValue('complete');
        await act(async () => {
            window.dispatchEvent(new Event('load'));
        });

        expect(loader).toHaveBeenCalledOnce();
        expect(canvas()).toBeInTheDocument();
    });

    test('not while the place is far from the screen; once started, stays mounted', async () => {
        const { Lazy, loader } = lazyScene();

        renderScene(Lazy);
        await report('near', false);

        expect(loader).not.toHaveBeenCalled();

        await report('near', true);

        expect(canvas()).toBeInTheDocument();

        await report('near', false);

        expect(canvas()).toBeInTheDocument();
        expect(loader).toHaveBeenCalledOnce();
    });

    test('never on a device that gets the flat version', async () => {
        vi.mocked(sceneSupport).mockReturnValue('flat');

        const { Lazy, loader } = lazyScene();

        renderScene(Lazy);
        await showScene();

        expect(loader).not.toHaveBeenCalled();
        expect(canvas()).toBeNull();
        expect(flat().closest('.invisible')).toBeNull();
    });
});

describe('failure returns the flat version', () => {
    function expectFlatOnly() {
        expect(canvas()).toBeNull();
        expect(flat().closest('.invisible')).toBeNull();
    }

    // React друкує впійману межею помилку — у цих тестах вона навмисна.
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    test('the chunk did not load', async () => {
        const { Lazy, loader } = lazyScene(() => Promise.reject(new Error('chunk')));

        renderScene(Lazy);
        await showScene();

        expect(loader).toHaveBeenCalledOnce();
        expectFlatOnly();
    });

    test('the scene throws', async () => {
        const { Lazy } = lazyScene(async () => ({
            default: () => {
                throw new Error('texture');
            }
        }));

        renderScene(Lazy);
        await showScene();

        expectFlatOnly();
    });

    test('the scene reports a failure after its first frame; no retry', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await showScene();
        await sceneSays('onReady');
        await sceneSays('onFail');

        expectFlatOnly();

        await report('near', false);
        await showScene();

        expectFlatOnly();
    });
});

describe('what the scene is told', () => {
    test('frameloop follows readiness, the screen and the tab', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await report('near', true);

        expect(scene.frameloop).toBe('demand');

        await sceneSays('onReady');

        expect(scene.frameloop).toBe('never');

        await report('onScreen', true);

        expect(scene.frameloop).toBe('always');

        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

        await act(async () => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        expect(scene.frameloop).toBe('never');

        visibility.mockReturnValue('visible');
        await act(async () => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        expect(scene.frameloop).toBe('always');
    });

    // spec «Scenes that move only on input» (3d-person-constellation, D6).
    test('a still scene draws on demand while on screen', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy, true);
        await showScene();
        await sceneSays('onReady');

        expect(scene.frameloop).toBe('demand');

        await report('onScreen', false);

        expect(scene.frameloop).toBe('never');
    });

    test('reduced motion turned on while the page is open', async () => {
        const { Lazy } = lazyScene();

        renderScene(Lazy);
        await showScene();
        await sceneSays('onReady');

        expect(scene.reducedMotion).toBe(false);

        await act(async () => {
            media.set(REDUCED_MOTION_QUERY, true);
        });

        expect(scene.reducedMotion).toBe(true);
        expect(scene.frameloop).toBe('demand');
    });
});
