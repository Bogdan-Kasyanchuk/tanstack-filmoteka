import { useInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query';

import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { recommendationsInfiniteQueryOptions } from '@/tmdb/media';
import type { Media } from '@/tmdb/schemas/cards';

import CardGrid from '../cards/CardGrid';
import MediaCard from '../cards/MediaCard';

import { detailsQueries } from './detailsQueries';
import DetailsSection from './DetailsSection';
import LoadMore from './LoadMore';

type Props = {
    media: Media,
    id: number
};

export default function Recommendations(props: Props) {
    const details = useSuspenseQuery(detailsQueries(props.media, props.id).details);
    const first = { page: details.data.recommendations, updatedAt: details.dataUpdatedAt };
    const input = { media: props.media, id: props.id, locale: getLocale() };

    const query = useInfiniteQuery(recommendationsInfiniteQueryOptions(input, first));

    // TMDB між сторінками буває повторює тайтл: одна картка на `key`
    // (Map лишає перше місце в порядку).
    const data = [ ...new Map(query.data.pages.flatMap(page => page.results).map(card => [ card.key, card ])).values() ];

    return (
        <DetailsSection
            id="recommendations"
            title={ m.section_recommendations() }
        >
            <CardGrid
                items={ data }
                render={ card => (
                    <MediaCard
                        card={ card }
                        sizes={ CARD_GRID_SIZES }
                    />
                ) }
            />
            <LoadMore
                canLoad={ query.hasNextPage }
                loading={ query.isFetchingNextPage }
                failed={ query.isFetchNextPageError }
                onLoad={ () => {
                    void query.fetchNextPage();
                } }
            />
        </DetailsSection>
    );
}
