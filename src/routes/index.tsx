import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import LocaleSwitcher from '@/components/LocaleSwitcher';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { mediaListQueryOptions } from '@/tmdb/lists';

// Заглушка головної: перевірка SSR, шрифтів і кирилиці, а з tmdb-data-layer —
// наскрізна перевірка даних (design.md, D12): loader → server fn → TMDB →
// дегідратація в HTML → гідратація → useSuspenseQuery без повторного запиту.
// Справжня головна — у зміні з hero.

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

function Index() {
    const { data } = useSuspenseQuery(popularMovies());

    return (
        <main className="flex flex-col gap-4 p-8">
            <LocaleSwitcher />
            <h1 className="font-display text-56 font-extrabold">{ m.page_home_title() }</h1>
            <p className="text-16 text-muted">{ m.page_site_description() }</p>

            <h2 className="font-display text-32 font-extrabold">{ m.section_popular_movies() }</h2>
            <ul
                data-testid="popular-movies"
                className="flex flex-col gap-1 text-16"
            >
                { data.results.slice(0, 5).map(movie => (
                    <li key={ movie.key }>{ movie.title }</li>
                )) }
            </ul>
        </main>
    );
}
