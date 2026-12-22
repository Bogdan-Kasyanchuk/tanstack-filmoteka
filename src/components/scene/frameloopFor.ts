export type SceneFrameloop = 'always' | 'demand' | 'never';

type SceneState = {
    // Перший кадр уже намальовано.
    ready: boolean,
    // Місце сцени на екрані, і вкладка видима.
    visible: boolean,
    reducedMotion: boolean,
    // Рухається лише від дій користувача.
    still?: boolean
};

// Режим кадрів `<Canvas>` (r3f-foundation, D4).
//
// - Перший кадр готується заздалегідь, доки місце ще за 200px від екрана, —
//   тому `demand` перевіряється раніше за «не видно».
// - Під reduced motion і в `still`-сцени (3d-person-constellation, D6) кадр —
//   лише на зміну стану або `invalidate()`.
//
// Кожна зміна режиму обнуляє `clock.elapsedTime`, тож сцени рахують рух від
// накопиченої `delta` (приклад — HelloPosterScene).
export function frameloopFor(state: SceneState): SceneFrameloop {
    if (!state.ready) {
        return 'demand';
    }

    if (!state.visible) {
        return 'never';
    }

    return state.reducedMotion || state.still ? 'demand' : 'always';
}
