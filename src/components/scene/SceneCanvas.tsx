import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, type CanvasProps, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';

import { useScene } from './sceneContext';

// Спільне для всіх сцен задає обгортка; решту (`camera`, `shadows`) — сцена.
type Props = Omit<CanvasProps, 'dpr' | 'fallback' | 'flat' | 'frameloop'> & {
    // Повернути плоску версію, якщо пристрій не встигає малювати. Вимикає лише
    // опора e2e (`HelloPosterScene`).
    watchFrameRate?: boolean
};

// Повільніше — плоска версія (3d-home-poster-ring, D9). Не 40–60, як у drei:
// енергозбереження iPhone обмежує браузер до 30, і сцена там має лишатися.
const MIN_FPS = 25;
const SAMPLE_MS = 250;
// Рішення — за близько 3 с: замір починається з наступного кадру після
// попереднього, тож за 10 кадрів/с він займає 400 ms, а за 25 — 320.
const SAMPLES = 8;
// `PerformanceMonitor` рахує кадри на обох краях заміру, тобто на один більше:
// за 250 ms це зайві 4 кадри на секунду.
const MEASURED_MIN_FPS = MIN_FPS + 1000 / SAMPLE_MS;

function frameRateBounds(): [ number, number ] {
    return [ MEASURED_MIN_FPS, Infinity ];
}

// Стоїть в одному `<Suspense>` з мешами сцени, тож монтується лише тоді, коли
// всі текстури завантажено. Просить кадр і каже «готово» вже після нього:
// `useFrame` іде перед малюванням, наступний `requestAnimationFrame` — після.
function FirstFrame() {
    const { onReady } = useScene();
    const invalidate = useThree(state => state.invalidate);
    const request = useRef(0);

    useEffect(() => {
        invalidate();

        return () => {
            // Ефект може повторитися вже після першого кадру: без обнулення
            // скасоване «готово» ніхто б не замовив знову.
            cancelAnimationFrame(request.current);
            request.current = 0;
        };
    }, [ invalidate ]);

    useFrame(() => {
        if (request.current === 0) {
            request.current = requestAnimationFrame(onReady);
        }
    });

    return null;
}

// Браузер забрав контекст (драйвер перезапустився, забагато вкладок з WebGL) —
// сцени більше немає. Ефект — layout: слухач має зникнути під час
// розмонтування, бо одразу після нього fiber сам звільняє контекст.
function ContextLoss() {
    const { onFail } = useScene();
    const canvas = useThree(state => state.gl.domElement);

    useLayoutEffect(() => {
        canvas.addEventListener('webglcontextlost', onFail);

        return () => {
            canvas.removeEventListener('webglcontextlost', onFail);
        };
    }, [ canvas, onFail ]);

    return null;
}

// `<Canvas>` з нашими значеннями (r3f-foundation, D5, D7).
//
// - `flat` — без tone mapping: постер має ті самі кольори, що в розмітці.
// - `dpr` до 1.5: на екранах 2–3× різниці майже не видно, а пікселів удвічі–
//   вчетверо менше.
// - Частота кадрів: 8 замірів, і якщо понад 75 % повільні — `onFail`. Лише
//   коли сцена справді рухається: під `demand` кадрів мало за задумом. Після
//   паузи монтується заново, тож час у прихованій вкладці в замір не входить.
// - Помилки текстур і самого WebGL `<Canvas>` прокидає назовні — їх ловить
//   межа в `Scene`. Його власний `fallback` не годиться: fiber кладе його
//   всередину `<canvas>`.
export default function SceneCanvas(props: Props) {
    const { frameloop, onFail } = useScene();
    const { watchFrameRate = true, children, ...canvas } = props;

    return (
        <Canvas
            { ...canvas }
            dpr={ [ 1, 1.5 ] }
            frameloop={ frameloop }
            flat
        >
            <ContextLoss />
            { watchFrameRate && frameloop === 'always' && (
                <PerformanceMonitor
                    ms={ SAMPLE_MS }
                    iterations={ SAMPLES }
                    bounds={ frameRateBounds }
                    onDecline={ onFail }
                />
            ) }
            <Suspense fallback={ null }>
                { children }
                <FirstFrame />
            </Suspense>
        </Canvas>
    );
}
