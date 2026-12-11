import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { mediaListQueryOptions } from '@/tmdb/lists';

// Заглушка головної: перевірка SSR, шрифтів і кирилиці, а з tmdb-data-layer —
// наскрізна перевірка даних (design.md, D12): loader → server fn → TMDB →
// дегідратація в HTML → гідратація → useSuspenseQuery без повторного запиту.
// Справжня головна — у зміні з hero.

// Ті самі опції в loader'і й компоненті — один запис кешу.
// Мова поки фіксована: визначення мови з URL — зміна з Paraglide.
const popularMovies = mediaListQueryOptions({ media: 'movie', type: 'popular', page: 1, locale: 'en' });

export const Route = createFileRoute('/')({
    loader: ({ context }) => context.queryClient.ensureQueryData(popularMovies),
    component: Index
});

function Index() {
    const { data } = useSuspenseQuery(popularMovies);

    return (
        <main className="flex flex-col gap-4 p-8">
            <h1 className="font-display text-56 font-extrabold">Filmoteka — Фільмотека</h1>
            <p className="text-16">Movies, TV shows and people from TMDB.</p>
            <p className="text-16 text-muted">Фільми, серіали та персони з TMDB. Ґанок, їжак, щастя, Євген.</p>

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
