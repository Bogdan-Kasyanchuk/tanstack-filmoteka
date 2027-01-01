import { createClientOnlyFn } from '@tanstack/react-start';
import { lazy, useRef, useState } from 'react';

import Scene from '@/components/scene/Scene';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';

import ReelBackdrop from './ReelBackdrop';
import type { ReelKind } from './reelLayout';

const LazyLostReelScene = lazy(createClientOnlyFn(() => import('./LostReelScene')));

// Декор 404 (3d-404-lost-reel; spec app-shell «Falling posters on the not-found
// page»): плоска версія, а де пристрій тягне 3D — постери, що падають.
//
// - Reduced motion — без `<Scene>` (D8): уся сцена — рух, нерухома виглядала б як
//   плоска версія, а коштувала б мегабайт.
// - `still` у спокої (D6): під час руху — `always`, тож частоту кадрів міряємо, а
//   коли все вляглося, кадрів немає.
export default function LostReel() {
    return useReducedMotion() ? <ReelBackdrop /> : <FallingReel />;
}

function FallingReel() {
    const backdrop = useRef<HTMLDivElement>(null);
    const [ resting, setResting ] = useState(false);

    // `translate` анімації `drift` — «0px -7.5px» або `none`.
    const driftOf = (kind: ReelKind, index: number) => {
        const frame = backdrop.current?.querySelectorAll(`[data-frame="${ kind }"]`)[ index ];
        const offset = frame ? getComputedStyle(frame).translate.split(' ')[ 1 ] : undefined;

        return offset ? parseFloat(offset) : 0;
    };

    return (
        <Scene
            fallback={
                <div
                    ref={ backdrop }
                    className="contents"
                >
                    <ReelBackdrop />
                </div>
            }
            className="absolute inset-0"
            still={ resting }
        >
            <LazyLostReelScene
                driftOf={ driftOf }
                onRest={ setResting }
            />
        </Scene>
    );
}
