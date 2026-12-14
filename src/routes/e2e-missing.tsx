import { createFileRoute } from '@tanstack/react-router';

import { getLocale } from '@/paraglide/runtime';
import { mediaDetailsQueryOptions } from '@/tmdb/media';

// Тестовий роут для e2e (app-shell-design-system, D5; баг 4.3): дані, яких
// немає в TMDB. Мок TMDB на невідомий фільм відповідає 404 → `fetchTmdb`
// кидає `notFound()` → server fn передає його клієнту як «не знайдено», а
// не як помилку. Документ — 404 зі сторінкою «не знайдено», клієнтський
// перехід (з e2e-titled) — та сама сторінка, а не сторінка помилки.
const missingMovie = () => mediaDetailsQueryOptions({ media: 'movie', id: 999999999, locale: getLocale() });

export const Route = createFileRoute('/e2e-missing')({
    loader: ({ context }) => context.queryClient.ensureQueryData(missingMovie())
});
