import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';

import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { Media } from '@/tmdb/schemas/cards';

import { detailsQueries } from './detailsQueries';
import DetailsSection from './DetailsSection';
import LoadMore from './LoadMore';
import ReviewCard from './ReviewCard';
import { visibleReviews } from './visibleReviews';

// Скільки відгуків додає кожен крок (spec «Reviews»).
const STEP = 6;

type Props = {
    media: Media,
    id: number
};

// Відгуки (spec «Reviews», D4): по 6 поверх сторінок TMDB по 20.
//
// - Запит той самий, що бере сторінка (`detailsQueries(…).reviews`, D2), тож
//   кеш спільний: дані, які приніс `loader`, тут уже є.
// - Без Suspense: поки даних немає чи запит упав — секції немає (`null`).
// - «Load more» спершу показує вже отримані; коли їх не лишилося, а в TMDB є
//   наступна сторінка, — запитує її і тоді показує ще 6. Помилка дотягування —
//   як у Recommendations: показане лишається, є повтор.
// - `visible` не в адресі: як і рекомендації, дозавантажене не переживає
//   перезавантаження.
export default function Reviews(props: Props) {
    const query = useInfiniteQuery(detailsQueries(props.media, props.id).reviews);
    const [ visible, setVisible ] = useState(STEP);
    const reviews = visibleReviews(query.data);

    if (reviews.length === 0) {
        return null;
    }

    const showMore = () => {
        setVisible(count => count + STEP);
    };

    const onLoad = () => {
        if (reviews.length > visible) {
            showMore();

            return;
        }

        void query.fetchNextPage().then(result => {
            if (result.isSuccess) {
                showMore();
            }
        });
    };

    return (
        <DetailsSection
            id="reviews"
            title={ m.section_reviews() }
        >
            <div
                className={
                    cn([
                        'grid gap-3',
                        'md:grid-cols-2 md:gap-6',
                        'lg:grid-cols-3'
                    ])
                }
            >
                { reviews.slice(0, visible).map(review => (
                    <ReviewCard
                        key={ review.key }
                        review={ review }
                    />
                )) }
            </div>
            <LoadMore
                canLoad={ reviews.length > visible || query.hasNextPage }
                loading={ query.isFetchingNextPage }
                failed={ query.isFetchNextPageError }
                onLoad={ onLoad }
            />
        </DetailsSection>
    );
}
