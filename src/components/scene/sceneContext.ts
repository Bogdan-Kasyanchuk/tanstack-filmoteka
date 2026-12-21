import { createContext, useContext } from 'react';

import type { SceneFrameloop } from './frameloopFor';

export type SceneContextValue = {
    frameloop: SceneFrameloop,
    // Сцена сама не рухається: `useFrame` одразу виходить.
    reducedMotion: boolean,
    // Перший кадр з усіма текстурами намальовано.
    onReady: () => void,
    // Далі працювати не може — повернути плоску версію.
    onFail: () => void
};

export const SceneContext = createContext<SceneContextValue | null>(null);

SceneContext.displayName = 'SceneContext';

// Що `<Scene>` каже сцені (r3f-foundation, D1). Працює і всередині `<Canvas>`:
// fiber прокидає контексти сторінки у своє дерево.
export function useScene() {
    const scene = useContext(SceneContext);

    if (!scene) {
        throw new Error('useScene: сцену треба рендерити всередині <Scene>');
    }

    return scene;
}
