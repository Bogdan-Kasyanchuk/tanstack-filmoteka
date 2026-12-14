import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { ChevronLeft, ChevronRight } from '@/components/icons';
import cn from '@/lib/cn';
import { paginationItems } from '@/lib/pagination';
import { m } from '@/paraglide/messages';

// Пагінація (spec ui-kit «Pagination»; app-shell-design-system, D9; баг 1.2).
// Відступ від сітки — 32 / 20 (дошки Movies / MobileMovies).
// Обидва набори номерів — у HTML, перемикає CSS: сервер не знає ширини, і
// гідратація не розходиться.

// Пункт 40×40 з дошки UI kit; поточна сторінка — колір лампи.
const ITEM = 'flex size-10 items-center justify-center rounded-12 text-14 font-bold';
const LINK = cn(ITEM, 'text-text transition hover:bg-white/6 aria-[current=page]:bg-lamp aria-[current=page]:text-lamp-ink');
const INERT = cn(ITEM, 'text-dim');

// Посилання «від поточної адреси»: та сама сторінка й search params, інший
// `page`; page 1 — адреса без `page` (ключ з `undefined` роутер викидає).
//
// `exact: true` — без нього search порівнюється частково: `{ type }`
// посилання «1» — частина `{ type, page: 30 }`, і «1» було б поточним завжди.
const link = (page: number, children: ReactNode, label?: string) => (
    <Link
        to="."
        search={ (prev: Record<string, unknown>) => ({ ...prev, page: page === 1 ? undefined : page }) }
        activeOptions={ { exact: true } }
        aria-label={ label }
        className={ LINK }
    >
        { children }
    </Link>
);

type Props = {
    page: number,
    totalPages: number
};

export default function Pagination(props: Props) {
    if (props.totalPages <= 1) {
        return null;
    }

    const renderItems = (slots: 5 | 7) => paginationItems(props.page, props.totalPages, slots).map((item, index) => (
        item === 'ellipsis'
            ? (
                <li
                    key={ `e${ index }` }
                    aria-hidden="true"
                    className={ INERT }
                >
                    …
                </li>
            )
            : <li key={ item }>{ link(item, item) }</li>
    ));

    return (
        <nav
            aria-label={ m.a11y_pagination() }
            className={
                cn([
                    'mt-5 flex flex-wrap items-center justify-center gap-1',
                    'md:mt-8'
                ])
            }
        >
            {
                props.page > 1
                    ? link(props.page - 1, <ChevronLeft />, m.a11y_previous_page())
                    : (
                        <span
                            aria-hidden="true"
                            className={ INERT }
                        >
                            <ChevronLeft />
                        </span>
                    )
            }

            <ul
                className={
                    cn([
                        'hidden gap-1',
                        'md:flex'
                    ])
                }
            >
                { renderItems(7) }
            </ul>

            <ul
                className={
                    cn([
                        'flex gap-1',
                        'md:hidden'
                    ])
                }
            >
                { renderItems(5) }
            </ul>

            {
                props.page < props.totalPages
                    ? link(props.page + 1, <ChevronRight />, m.a11y_next_page())
                    : (
                        <span
                            aria-hidden="true"
                            className={ INERT }
                        >
                            <ChevronRight />
                        </span>
                    )
            }
        </nav>
    );
}
