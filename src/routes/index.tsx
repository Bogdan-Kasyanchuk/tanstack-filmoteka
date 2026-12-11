import { createFileRoute } from '@tanstack/react-router';

// Заглушка головної: перевірка SSR, шрифтів і кирилиці.
// Справжня головна — у зміні з hero.
export const Route = createFileRoute('/')({
    component: Index
});

function Index() {
    return (
        <main className="flex flex-col gap-4 p-8">
            <h1 className="font-display text-56 font-extrabold">Filmoteka — Фільмотека</h1>
            <p className="text-16">Movies, TV shows and people from TMDB.</p>
            <p className="text-16 text-muted">Фільми, серіали та персони з TMDB. Ґанок, їжак, щастя, Євген.</p>
        </main>
    );
}
