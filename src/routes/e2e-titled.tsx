import { Link, createFileRoute } from '@tanstack/react-router';

import { seo } from '@/lib/seo';

// Тестовий роут для e2e: власний title (document.spec.ts) і внутрішні
// посилання — для префікса мови в `<Link>` і `og:url` після клієнтської
// навігації (i18n.spec.ts), стани завантаження й помилки та клієнтський
// «не знайдено» (states.spec.ts), невалідний search списку при клієнтському
// переході (lists.spec.ts), невалідний id і неіснуючий серіал при клієнтському
// переході (details.spec.ts), тайтл без схожих при клієнтському переході
// (similar.spec.ts; 550551 — `SIMILAR_NONE_ID` мока TMDB), неіснуючий сезон
// і епізод при клієнтському переході (season.spec.ts), неіснуюча людина при
// клієнтському переході (person.spec.ts).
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
            { /* `as never`: id не числом навмисно — `params.parse` має дати 404. */ }
            <Link
                to="/movies/$id"
                params={ { id: 'abc' } as never }
            >
                Invalid movie id
            </Link>
            <Link
                to="/tv-shows/$id"
                params={ { id: 999999999 } }
            >
                Missing TV show
            </Link>
            <Link
                to="/movies/$id/similar"
                params={ { id: 550551 } }
            >
                Movie without similar
            </Link>
            <Link
                to="/tv-shows/$id/season/$season"
                params={ { id: 1396, season: 99 } }
            >
                Missing season
            </Link>
            { /* Епізод 99 — валідний за типом, але в сезоні його немає: 404 дає запит епізоду. */ }
            <Link
                to="/tv-shows/$id/season/$season"
                params={ { id: 1396, season: 1 } }
                search={ { episode: 99 } }
            >
                Invalid episode
            </Link>
            <Link
                to="/people/$id"
                params={ { id: 999999999 } }
            >
                Missing person
            </Link>
        </div>
    );
}
