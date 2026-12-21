import { Canvas, type CanvasProps, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';

import { useScene } from './sceneContext';

// Спільне для всіх сцен задає обгортка; решту (`camera`, `shadows`) — сцена.
type Props = Omit<CanvasProps, 'dpr' | 'fallback' | 'flat' | 'frameloop'>;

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
// - Помилки текстур і самого WebGL `<Canvas>` прокидає назовні — їх ловить
//   межа в `Scene`. Його власний `fallback` не годиться: fiber кладе його
//   всередину `<canvas>`.
export default function SceneCanvas(props: Props) {
    const { frameloop } = useScene();

    return (
        <Canvas
            { ...props }
            dpr={ [ 1, 1.5 ] }
            frameloop={ frameloop }
            flat
        >
            <ContextLoss />
            <Suspense fallback={ null }>
                { props.children }
                <FirstFrame />
            </Suspense>
        </Canvas>
    );
}
