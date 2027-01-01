import { CatchBoundary } from '@tanstack/react-router';
import { type ReactNode, Suspense, useRef, useState, useSyncExternalStore } from 'react';

import cn from '@/lib/cn';
import { useDocumentVisible } from '@/lib/hooks/useDocumentVisible';
import { useInView } from '@/lib/hooks/useInView';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';

import { frameloopFor } from './frameloopFor';
import { SceneContext } from './sceneContext';
import { sceneSupport } from './sceneSupport';

type Props = {
    // Плоска версія: повноцінний вміст місця, є в HTML сервера.
    fallback: ReactNode,
    // Сцена з `lazy(createClientOnlyFn(() => import('./XScene')))`.
    children: ReactNode,
    // Розмір місця задає сторінка — від сцени він не залежить.
    className?: string,
    // Сама не рухається, лише від дій користувача: у спокої кадрів немає.
    still?: boolean
};

// `flat` → `loading` (код і текстури вантажаться) → `ready`; з будь-якого
// місця — `failed`, і назад дороги немає до перезавантаження сторінки.
type Status = 'flat' | 'loading' | 'ready' | 'failed';

// Починаємо вантажити трохи раніше, ніж місце з'явиться на екрані.
const NEAR_SCREEN = '200px';

function subscribeToLoad(onChange: () => void) {
    window.addEventListener('load', onChange);

    return () => {
        window.removeEventListener('load', onChange);
    };
}

const renderNothing = () => null;

// Місце 3D-сцени на сторінці (r3f-foundation, D1, D2, D5; spec scene-3d).
// DOM-половина, без three.js: показує плоску версію, вирішує, чи й коли
// вантажити сцену, і повертає плоску версію за будь-якої відмови.
//
//   const LazyRingScene = lazy(createClientOnlyFn(() => import('./RingScene')));
//
//   <Scene fallback={ <PosterRing … /> }><LazyRingScene … /></Scene>
export default function Scene(props: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [ status, setStatus ] = useState<Status>('flat');
    const near = useInView(ref, { rootMargin: NEAR_SCREEN, initial: false });
    const onScreen = useInView(ref, { initial: false });
    const documentVisible = useDocumentVisible();
    const reducedMotion = useReducedMotion();

    // Серверний знімок «ні»: сервер і гідратація завжди бачать плоску версію,
    // тож `<ClientOnly>` не потрібен. Пристрій питаємо останнім — пробний
    // контекст WebGL не має заважати завантаженню сторінки.
    const allowed = useSyncExternalStore(
        subscribeToLoad,
        () => near && document.readyState === 'complete' && sceneSupport() === 'ok',
        () => false
    );

    // Почали — тримаємо змонтованою, хоч місце й пішло з екрана.
    if (allowed && status === 'flat') {
        setStatus('loading');
    }

    const ready = status === 'ready';

    const onReady = () => {
        setStatus(current => (current === 'loading' ? 'ready' : current));
    };

    const onFail = () => {
        setStatus('failed');
    };

    return (
        <div
            ref={ ref }
            className={ cn('relative', props.className) }
        >
            { /* Не розмонтовуємо: після відмови вона повертається без нових
                запитів. `visibility` з переходом ховає її аж наприкінці
                появи полотна, тож порожнього місця між ними немає. */ }
            <div className={ cn('size-full transition-[visibility]', { invisible: ready }) }>
                { props.fallback }
            </div>
            { (status === 'loading' || ready) && (
                <div
                    aria-hidden="true"
                    // Поки полотно невидиме, кліків воно не ловить.
                    inert={ !ready }
                    className={ cn('absolute inset-0 transition-opacity', ready ? 'opacity-100' : 'opacity-0') }
                >
                    <CatchBoundary
                        getResetKey={ () => 'scene' }
                        errorComponent={ renderNothing }
                        onCatch={ onFail }
                    >
                        <Suspense fallback={ null }>
                            <SceneContext
                                value={
                                    {
                                        frameloop: frameloopFor({ ready, visible: onScreen && documentVisible, reducedMotion, still: props.still }),
                                        reducedMotion,
                                        onReady,
                                        onFail
                                    }
                                }
                            >
                                { props.children }
                            </SceneContext>
                        </Suspense>
                    </CatchBoundary>
                </div>
            ) }
        </div>
    );
}
