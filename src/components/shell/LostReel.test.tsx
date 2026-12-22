import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { sceneSupport } from '@/components/scene/sceneSupport';
import { REDUCED_MOTION_QUERY } from '@/lib/hooks/useReducedMotion';

import { type FakeIntersectionObserver, stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import ErrorPage from './ErrorPage';
import LostReel from './LostReel';
import type { LostReelSceneProps } from './LostReelScene';
import NotFoundPage from './NotFoundPage';

// 3d-404-lost-reel, D1, D6, D8; spec scene-3d «Reduced motion», «Scenes that come
// to rest», app-shell «Error page». Сцена підроблена — без three.js і фізики.
const { requested, sceneProps } = vi.hoisted(() => ({
    requested: vi.fn(),
    sceneProps: { current: null as LostReelSceneProps | null }
}));

vi.mock('@/components/scene/sceneSupport', () => ({ sceneSupport: vi.fn() }));
vi.mock('./LostReelScene', async () => {
    requested();

    const { useEffect } = await import('react');
    const { useScene } = await import('@/components/scene/sceneContext');

    return {
        default: function FakeScene(props: LostReelSceneProps) {
            const { frameloop, onReady } = useScene();

            useEffect(() => {
                sceneProps.current = props;
                onReady();
            });

            return (
                <canvas
                    data-testid="canvas"
                    data-frameloop={ frameloop }
                />
            );
        }
    };
});

let observers: FakeIntersectionObserver[];
let media: ReturnType<typeof stubMatchMedia>;

async function showPlace() {
    await act(async () => {
        for (const observer of observers) {
            observer.targets.forEach(target => {
                observer.report(target, true);
            });
        }
    });
    // Чанк сцени — справжній динамічний імпорт.
    await act(async () => {
        await vi.dynamicImportSettled();
    });
}

const canvas = () => screen.queryByTestId('canvas');
const backdrop = () => screen.getByTestId('reel-backdrop');

function withQuery(ui: ReactNode) {
    return <QueryClientProvider client={ new QueryClient() }>{ ui }</QueryClientProvider>;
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

// Перший у файлі: модуль сцени вантажиться один раз на всі тести.
test('reduced motion: only the flat decor, the scene is never requested', async () => {
    media.set(REDUCED_MOTION_QUERY, true);
    render(<LostReel />);
    await showPlace();

    expect(backdrop()).toBeInTheDocument();
    expect(canvas()).toBeNull();
    expect(requested).not.toHaveBeenCalled();
});

describe('LostReel', () => {
    test('the scene replaces the flat decor', async () => {
        render(<LostReel />);
        await showPlace();

        expect(canvas()).toBeInTheDocument();
        expect(backdrop().closest('.invisible')).not.toBeNull();
    });

    test('reduced motion turned on while the scene is open: the flat decor returns', async () => {
        render(<LostReel />);
        await showPlace();
        await act(async () => {
            media.set(REDUCED_MOTION_QUERY, true);
        });

        expect(canvas()).toBeNull();
        expect(backdrop().closest('.invisible')).toBeNull();
    });

    test('frames on demand only while everything rests', async () => {
        render(<LostReel />);
        await showPlace();

        expect(canvas()).toHaveAttribute('data-frameloop', 'always');

        await act(async () => {
            sceneProps.current!.onRest(true);
        });

        expect(canvas()).toHaveAttribute('data-frameloop', 'demand');

        await act(async () => {
            sceneProps.current!.onRest(false);
        });

        expect(canvas()).toHaveAttribute('data-frameloop', 'always');
    });

    test('reduced motion turned on and off again: the new scene starts moving', async () => {
        render(<LostReel />);
        await showPlace();
        await act(async () => {
            sceneProps.current!.onRest(true);
        });

        for (const reduce of [ true, false ]) {
            await act(async () => {
                media.set(REDUCED_MOTION_QUERY, reduce);
            });
        }

        await showPlace();

        expect(canvas()).toHaveAttribute('data-frameloop', 'always');
    });

    test('tells the scene how far the flat frames have drifted', async () => {
        render(<LostReel />);
        await showPlace();

        const frames = backdrop().querySelectorAll<HTMLElement>('[data-frame]');

        frames.forEach((frame, index) => {
            frame.style.translate = index === 6 ? '0px -7.5px' : 'none';
        });

        // Рамок 5 + 4: сьома — друга на mobile.
        expect(sceneProps.current!.driftOf('mobile', 1)).toBe(-7.5);
        expect(sceneProps.current!.driftOf('mobile', 0)).toBe(0);
        expect(sceneProps.current!.driftOf('desktop', 1)).toBe(0);
    });
});

describe('pages', () => {
    test('not found: the decor comes to life', async () => {
        await renderAtUrl(withQuery(<NotFoundPage />), '/nope');
        await showPlace();

        expect(canvas()).toBeInTheDocument();
    });

    test('error: the decor stays flat', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await renderAtUrl(withQuery(<ErrorPage
            error={ new Error('TMDB') }
            reset={ vi.fn() }
        />), '/');
        await showPlace();

        expect(backdrop()).toBeInTheDocument();
        expect(canvas()).toBeNull();
    });
});
