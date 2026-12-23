import { type ReconcilerRoot, type RenderProps, createRoot, events } from '@react-three/fiber';
import { CatchBoundary } from '@tanstack/react-router';
import { type ComponentProps, useInsertionEffect, useLayoutEffect, useRef, useState } from 'react';

import cn from '@/lib/cn';

import './catalogue';
import { SceneContext, useScene } from './sceneContext';

export type CanvasRootProps = Pick<RenderProps<HTMLCanvasElement>, 'camera' | 'dpr' | 'flat' | 'frameloop' | 'gl'> & Omit<ComponentProps<'div'>, 'ref'> & {
    // Скільки мілісекунд розмір має не мінятися, щоб сцена його взяла: для сцени,
    // яку зміна розміру починає спочатку.
    resizeDelay?: number
};

const NO_SIZE = { width: 0, height: 0, top: 0, left: 0 };

const renderNothing = () => null;

// Заміна `<Canvas>` із fiber (polish-a11y-perf, D6): той реєструє весь three.js, а
// `createRoot` — лише те, що в `catalogue.ts`. Це −44 KB gzip на кожній сцені.
//
// - Розмір — `offsetWidth` / `offsetHeight`, без CSS-перетворень: полотно
//   всередині `scale-*` інакше зменшилося б удруге. Доки він нульовий, сцени немає.
// - Помилка сцени чи WebGL кидається тут, у дереві сторінки, — її ловить межа в
//   `Scene`.
// - Події слухає `<div>`, а не полотно: туди ж ставить свої пропси сцена.
// - Дерево fiber контекстів сторінки не бачить; `SceneContext` передано явно.
// - Контекст WebGL звільняє cleanup insertion-ефекту: StrictMode, на відміну від
//   інших ефектів, його не повторює.
export default function CanvasRoot(props: CanvasRootProps) {
    const { camera, dpr, flat, frameloop, gl, resizeDelay = 0, className, children, ...div } = props;
    const scene = useScene();
    const divRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rootRef = useRef<ReconcilerRoot<HTMLCanvasElement>>(null);
    const [ size, setSize ] = useState(NO_SIZE);
    const [ failure, setFailure ] = useState<{ error: unknown } | null>(null);

    if (failure) {
        throw failure.error;
    }

    useLayoutEffect(() => {
        const element = divRef.current!;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const measure = () => {
            const width = element.offsetWidth;
            const height = element.offsetHeight;

            setSize(current => (current.width === width && current.height === height ? current : { ...NO_SIZE, width, height }));
        };

        const observer = new ResizeObserver(() => {
            clearTimeout(timer);

            if (resizeDelay > 0) {
                timer = setTimeout(measure, resizeDelay);
            } else {
                measure();
            }
        });

        measure();
        observer.observe(element);

        return () => {
            clearTimeout(timer);
            observer.disconnect();
        };
    }, [ resizeDelay ]);

    useInsertionEffect(() => {
        return () => {
            rootRef.current?.unmount();
            rootRef.current = null;
        };
    }, []);

    useLayoutEffect(() => {
        if (size.width === 0 || size.height === 0) {
            return;
        }

        const onError = (error: unknown) => {
            setFailure({ error });
        };

        // `configure` сам порівнює пропси з попередніми.
        const root = rootRef.current ??= createRoot(canvasRef.current!);

        root.configure({
            camera,
            dpr,
            events,
            flat,
            frameloop,
            gl,
            size,
            onCreated: state => {
                state.events.connect?.(divRef.current!);
            }
        }).catch(onError);

        if (root.ready.status !== 'fulfilled') {
            return;
        }

        root.render(
            <CatchBoundary
                getResetKey={ () => 'canvas' }
                errorComponent={ renderNothing }
                onCatch={ onError }
            >
                <SceneContext value={ scene }>
                    { children }
                </SceneContext>
            </CatchBoundary>
        );
    }, [ size, camera, dpr, flat, frameloop, gl, scene, children ]);

    return (
        <div
            { ...div }
            ref={ divRef }
            className={ cn('pointer-events-auto relative size-full overflow-hidden', className) }
        >
            <canvas
                ref={ canvasRef }
                className="block"
            />
        </div>
    );
}
