import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import CardGrid from '@/components/cards/CardGrid';
import MediaCard from '@/components/cards/MediaCard';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { mediaListQueryOptions } from '@/tmdb/lists';

// Заглушка головної: перевірка SSR, шрифтів і кирилиці, а з tmdb-data-layer —
// наскрізна перевірка даних (design.md, D12): loader → server fn → TMDB →
// дегідратація в HTML → гідратація → useSuspenseQuery без повторного запиту.
// З app-shell-design-system — популярні фільми сіткою карток; перемикач мови
// живе в хедері. Справжня головна — у зміні з hero.

// Ті самі опції в loader'і й компоненті — один запис кешу.
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова береться з
// `getLocale()` у момент виклику. На сервері модуль один на всі запити —
// константа «заморозила» б мову першого запиту для всіх наступних.
// У loaderDeps мова не потрібна: вона змінюється лише разом із документом,
// а в ключі Query вона вже є.
const popularMovies = () => mediaListQueryOptions({ media: 'movie', type: 'popular', page: 1, locale: getLocale() });

export const Route = createFileRoute('/')({
    loader: ({ context }) => context.queryClient.ensureQueryData(popularMovies()),
    component: Index
});

// Перший ряд сітки (5 карток на desktop) — над згином: вантажиться одразу.
const FIRST_ROW = 5;

function Index() {
    const { data } = useSuspenseQuery(popularMovies());

    return (
        <div
            className={
                cn([
                    CONTAINER,
                    'flex flex-col gap-5 pt-4',
                    'md:pt-8'
                ])
            }
        >
            <div>
                <h1
                    className={
                        cn([
                            'font-display text-44 leading-[1.05] font-extrabold',
                            'md:text-72'
                        ])
                    }
                >
                    { m.page_home_title() }
                </h1>
                <p className="mt-3 text-16 text-muted">{ m.page_site_description() }</p>
            </div>

            <h2 className="font-display text-32 font-extrabold">{ m.section_popular_movies() }</h2>
            <CardGrid
                items={ data.results }
                render={ (movie, index) => (
                    <MediaCard
                        card={ movie }
                        sizes={ CARD_GRID_SIZES }
                        priority={ index < FIRST_ROW }
                    />
                ) }
                testId="popular-movies"
            />
        </div>
    );
}
