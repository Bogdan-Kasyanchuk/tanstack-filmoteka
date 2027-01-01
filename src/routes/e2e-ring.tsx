import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { createClientOnlyFn } from '@tanstack/react-start';
import { lazy, useRef, useState } from 'react';

import HeroControls from '@/components/home/HeroControls';
import PosterRing from '@/components/home/PosterRing';
import { useHeroCarousel } from '@/components/home/useHeroCarousel';
import Scene from '@/components/scene/Scene';
import cn from '@/lib/cn';
import { getLocale } from '@/paraglide/runtime';
import { homeHeroQueryOptions } from '@/tmdb/lists';

const LazyPosterRingScene = lazy(createClientOnlyFn(() => import('@/components/home/PosterRingScene')));

const hero = () => homeHeroQueryOptions({ locale: getLocale() });

// Тестовий роут (3d-home-poster-ring, D10; tests/e2e/ring-scene.spec.ts): 3D-двійник
// кільця hero. На головній — CSS-кільце, бо різниці не видно; сцена лишилась
// зразком (світло, `damp`, кліки по мешах) і опорою для перевірки частоти кадрів.
// У меню й посиланнях немає.
export const Route = createFileRoute('/e2e-ring')({
    loader: ({ context }) => context.queryClient.ensureQueryData(hero()),
    component: RouteComponent
});

function RouteComponent() {
    const { data } = useSuspenseQuery(hero());
    const block = useRef<HTMLDivElement>(null);
    const carousel = useHeroCarousel({ total: data.length, canAutoplay: false });
    const [ dragging, setDragging ] = useState(false);
    const [ opened, setOpened ] = useState<number>();

    const actions = {
        onMove: carousel.move,
        onOpen: () => {
            setOpened(carousel.index + 1);
        },
        onDragChange: setDragging
    };

    // Плоске кільце хитається CSS-анімацією — сцена продовжує з її фази.
    const swayStart = () => {
        const animation = block.current?.querySelector('[data-sway]')?.getAnimations()[ 0 ];

        return Number(animation?.currentTime ?? 0) / 1000;
    };

    // Блок — як у hero. Місце сцени на 80px більше з кожного боку: передній
    // постер виступає за блок, і полотно його обрізало б.
    return (
        <div className="flex flex-col items-center gap-20 overflow-hidden py-20">
            <div
                ref={ block }
                data-testid="ring"
                className={
                    cn([
                        'relative h-41 w-full',
                        'md:h-86 md:w-191.5 md:scale-95'
                    ])
                }
            >
                <Scene
                    fallback={
                        <PosterRing
                            items={ data }
                            position={ carousel.position }
                            className="absolute inset-20"
                            { ...actions }
                        />
                    }
                    className="absolute -inset-20"
                >
                    <LazyPosterRingScene
                        items={ data }
                        position={ carousel.position }
                        swayStart={ swayStart }
                        { ...actions }
                    />
                </Scene>
            </div>
            <HeroControls
                index={ carousel.index }
                total={ data.length }
                paused={ carousel.paused }
                reducedMotion
                onPrevious={ carousel.previous }
                onNext={ carousel.next }
                onTogglePause={ carousel.togglePause }
            />
            <output>{ `opened: ${ opened ?? 'none' }, dragging: ${ dragging }` }</output>
        </div>
    );
}
