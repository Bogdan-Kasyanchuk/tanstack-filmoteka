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
    items: Crumb[],
    // Крихти поверх бекдропа (hero): `muted` на світлому кадрі не читається.
    overImage?: boolean
};

// Хлібні крихти (spec ui-kit «Page heading», D8). Сірі дошки `#b4b4c0` /
// `#e8e8ec` зведено до `muted` / `text` (Відхилення, 3).
//
// Mobile — один рядок, що гортається вбік із затемненням країв, як таби
// секцій деталей (`edge-fade`). Рядок виходить у падінги контейнера
// (`-mx-5 px-5`), тож затемнення лягає на поля, а не на «Home»; `py-1` — місце
// для обводки фокуса, яку інакше обрізав би `overflow`. Від md — перенос.
export default function Breadcrumbs(props: Props) {
    const levels: Crumb[] = [ { label: m.nav_home(), to: '/' }, ...props.items ];

    return (
        <nav aria-label={ m.a11y_breadcrumb() }>
            <ol
                className={
                    cn([
                        '-mx-5 -my-1 flex items-center gap-2 overflow-x-auto scrollbar-none px-5 py-1 text-14 leading-4 font-semibold whitespace-nowrap edge-fade',
                        props.overImage ? 'text-text/80' : 'text-muted',
                        'md:mx-0 md:my-0 md:flex-wrap md:overflow-visible md:px-0 md:py-0 md:text-16 md:leading-5 md:whitespace-normal md:mask-none'
                    ])
                }
            >
                { levels.map((level, index) => {
                    const current = index === levels.length - 1;

                    return (
                        <li
                            key={ `${ index }-${ level.label }` }
                            className="flex shrink-0 items-center gap-2"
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
