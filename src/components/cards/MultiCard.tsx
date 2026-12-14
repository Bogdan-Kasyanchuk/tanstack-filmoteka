import type { Card } from '@/tmdb/schemas/cards';

import MediaCard from './MediaCard';
import PersonCard from './PersonCard';

type Props = {
    card: Card,
    sizes: string,
    priority?: boolean
};

// Картка запису змішаного списку (тренди, пошук) — D7, O9. Єдине місце, де
// розрізняється `media`: сторінки не пишуть своїх `switch`.
export default function MultiCard(props: Props) {
    switch (props.card.media) {
        case 'person':
            return (
                <PersonCard
                    card={ props.card }
                    sizes={ props.sizes }
                    priority={ props.priority }
                />
            );
        default:
            return (
                <MediaCard
                    card={ props.card }
                    sizes={ props.sizes }
                    priority={ props.priority }
                />
            );
    }
}
