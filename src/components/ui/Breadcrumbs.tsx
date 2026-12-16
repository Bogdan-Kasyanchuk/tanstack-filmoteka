import { Link, type LinkComponentProps } from '@tanstack/react-router';

import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

export type Crumb = {
    label: string,
    to?: LinkComponentProps[ 'to' ],
    // параметри шляху `to` — крихта на сторінку тайтлу (`/movies/$id`)
    params?: LinkComponentProps[ 'params' ]
};

type Props = {
    // Рівні після «Home»: головна в крихтах є завжди, тож її не передають.
    // Останній — поточна сторінка, без посилання.
    items: Crumb[]
};

// Хлібні крихти (spec ui-kit «Page heading», D8). Сірі дошки `#b4b4c0` /
// `#e8e8ec` зведено до `muted` / `text` (Відхилення, 3).
export default function Breadcrumbs(props: Props) {
    const levels: Crumb[] = [ { label: m.nav_home(), to: '/' }, ...props.items ];

    return (
        <nav aria-label={ m.a11y_breadcrumb() }>
            <ol
                className={
                    cn([
                        'flex flex-wrap items-center gap-2 text-14 leading-4 font-semibold text-muted',
                        'md:text-16 md:leading-5'
                    ])
                }
            >
                { levels.map((level, index) => {
                    const current = index === levels.length - 1;

                    return (
                        <li
                            key={ `${ index }-${ level.label }` }
                            className="flex items-center gap-2"
                        >
                            { index > 0 ? <span aria-hidden="true">/</span> : null }
                            { level.to && !current ? (
                                <Link
                                    to={ level.to }
                                    params={ level.params }
                                    className="rounded-8 transition hover:text-white"
                                >
                                    { level.label }
                                </Link>
                            ) : (
                                <span
                                    aria-current={ current ? 'page' : undefined }
                                    className="text-text"
                                >
                                    { level.label }
                                </span>
                            ) }
                        </li>
                    );
                }) }
            </ol>
        </nav>
    );
}
