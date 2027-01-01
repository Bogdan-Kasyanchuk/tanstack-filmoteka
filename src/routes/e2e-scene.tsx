import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { createClientOnlyFn } from '@tanstack/react-start';
import { lazy } from 'react';

import Scene from '@/components/scene/Scene';
import TmdbImage from '@/components/ui/TmdbImage';
import { getLocale } from '@/paraglide/runtime';
import { mediaDetailsQueryOptions } from '@/tmdb/media';

const LazyHelloPosterScene = lazy(createClientOnlyFn(() => import('@/components/scene/HelloPosterScene')));

const movie = () => mediaDetailsQueryOptions({ media: 'movie', id: 550, locale: getLocale() });

// Тестовий роут для e2e (r3f-foundation, D9; tests/e2e/scene.spec.ts): дві
// однакові сцени — угорі сторінки й далеко під першим екраном, щоб перевірити
// завантаження за прокруткою й паузу поза екраном. У меню й посиланнях немає.
export const Route = createFileRoute('/e2e-scene')({
    loader: ({ context }) => context.queryClient.ensureQueryData(movie()),
    component: RouteComponent
});

function RouteComponent() {
    const { data } = useSuspenseQuery(movie());

    return (
        <div className="flex flex-col items-center gap-500 py-10">
            <PosterScene
                testId="scene-top"
                posterPath={ data.posterPath! }
            />
            <PosterScene
                testId="scene-bottom"
                posterPath={ data.posterPath! }
            />
        </div>
    );
}

type PosterSceneProps = {
    testId: string,
    posterPath: string
};

// Постер займає 80% місця: решта — запас, щоб повернутий бокс не обрізало
// краєм полотна. Те саме число — `POSTER_SHARE` у HelloPosterScene.
function PosterScene(props: PosterSceneProps) {
    return (
        <div data-testid={ props.testId }>
            <Scene
                fallback={
                    <div className="absolute inset-1/10">
                        <TmdbImage
                            kind="poster"
                            path={ props.posterPath }
                            alt=""
                            sizes="192px"
                            className="size-full object-cover"
                        />
                    </div>
                }
                className="h-90 w-60"
            >
                <LazyHelloPosterScene posterPath={ props.posterPath } />
            </Scene>
        </div>
    );
}
