import { useRouterState } from '@tanstack/react-router';

// Лінія переходу під хедером (app-shell-design-system, D4; O14): стан
// роутера, без таймерів і подій. Підписка через `select` — компонент
// перерендерюється лише тоді, коли змінюється саме `pending`.
//
// Затримку 150 мс і рух дає `animate-progress` (app.css): миттєвий перехід
// (prefetch, кеш) лінію не блимає. Під `reduce` — статична лінія на всю
// ширину. Прихована від допоміжних технологій: стан оголошує сторінка
// завантаження.
export default function ProgressBar() {
    const pending = useRouterState({ select: state => state.status === 'pending' });

    if (!pending) {
        return null;
    }

    return (
        <div
            aria-hidden="true"
            data-testid="navigation-progress"
            className="pointer-events-none absolute top-full left-0 h-0.75 w-0 animate-progress bg-lamp opacity-0 shadow-lamp motion-reduce:w-full motion-reduce:opacity-100"
        />
    );
}
