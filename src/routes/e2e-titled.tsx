import { Link, createFileRoute } from '@tanstack/react-router';

import { seo } from '@/lib/seo';

// Тестовий роут для e2e: власний title (document.spec.ts) і внутрішні
// посилання — для префікса мови в `<Link>` і `og:url` після клієнтської
// навігації (i18n.spec.ts), стани завантаження й помилки та клієнтський
// «не знайдено» (states.spec.ts), невалідний search списку при клієнтському
// переході (lists.spec.ts).
export const Route = createFileRoute('/e2e-titled')({
    head: () => ({ meta: seo({ title: 'Movies' }) }),
    component: RouteComponent
});

function RouteComponent() {
    return (
        <div>
            <p>Hello e2e-titled</p>
            <Link to="/">Home</Link>
            <Link to="/e2e-missing">Missing movie</Link>
            { /* `as never`: невалідний search навмисно — типи роуту його не пускають. */ }
            <Link
                to="/movies"
                search={ { type: 550 } as never }
            >
                Invalid movie list
            </Link>
        </div>
    );
}
