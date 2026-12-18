import type { Card } from '@/tmdb/schemas/cards';

import SearchRow from './SearchRow';

type Props = {
    cards: readonly Card[],
    query?: string
};

// Список рядків попапа: посилання у списку, а не `role="listbox"` (відхилення 2).
export default function SearchRows(props: Props) {
    return (
        <ul className="flex flex-col gap-2">
            { props.cards.map(card => (
                <li key={ card.key }>
                    <SearchRow
                        card={ card }
                        query={ props.query }
                    />
                </li>
            )) }
        </ul>
    );
}
