import type { ReactNode } from 'react';

import { CARD_GRID } from './grid';

type Props<TItem extends { key: string }> = {
    items: TItem[],
    // Картка запису; `index` — щоб сторінка позначила перший ряд `priority`.
    render: (item: TItem, index: number) => ReactNode,
    testId?: string
};

// Сітка карток (D7, spec ui-kit «Card grid»): список, елемент на картку.
// Ключ — `key` view model (`movie-550`): фільм і серіал з однаковим id не
// збігаються.
export default function CardGrid<TItem extends { key: string }>(props: Props<TItem>) {
    return (
        <ul
            data-testid={ props.testId }
            className={ CARD_GRID }
        >
            { props.items.map((item, index) => (
                <li
                    key={ item.key }
                    className="min-w-0"
                >
                    { props.render(item, index) }
                </li>
            )) }
        </ul>
    );
}
