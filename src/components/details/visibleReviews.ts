import type { InfiniteData } from '@tanstack/react-query';

import type { Page } from '@/tmdb/schemas/cards';
import type { Review } from '@/tmdb/schemas/reviews';

// Відгуки, які показуємо (D4, баг 5.2): з усіх отриманих сторінок, лише з
// текстом (порожній розбір уже звів до `[]`). Її беруть і `Reviews`, і умова секції на сторінці (D2), тож
// секція не з'являється заради самих порожніх відгуків.
export function visibleReviews(data: InfiniteData<Page<Review>> | undefined): Review[] {
    return data?.pages.flatMap(page => page.results).filter(review => review.content.length > 0) ?? [];
}
