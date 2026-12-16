import { useSuspenseQuery } from '@tanstack/react-query';

import MediaCard from '@/components/cards/MediaCard';
import ButtonLink from '@/components/ui/ButtonLink';
import CardRow from '@/components/ui/CardRow';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { CARD_ROW_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Card, Media, MediaCard as MediaCardData } from '@/tmdb/schemas/cards';

import { detailsQueries } from './detailsQueries';

type Props = {
    media: Media,
    id: number
};

function isMedia(card: Card): card is MediaCardData {
    return card.media !== 'person';
}

// Trending today під сторінкою деталей (spec «Trending today on details»;
// D12): тренди дня того самого типу. Запит — рівно той, що `/trending?type=…`
// будує для першої сторінки, тож «All trending … today» бере кеш.
export default function TrendingToday(props: Props) {
    const { data } = useSuspenseQuery(detailsQueries(props.media, props.id).trending);
    const cards = data.results.filter(isMedia);

    if (cards.length === 0) {
        return null;
    }

    return (
        <div className={ CONTAINER }>
            <CardRow
                title={ m.section_trending_today() }
                items={ cards }
                variant="media"
                render={ card => (
                    <MediaCard
                        card={ card }
                        sizes={ CARD_ROW_SIZES }
                    />
                ) }
                footer={ (
                    <div
                        className={
                            cn([
                                'mt-5 flex justify-center',
                                'md:mt-8'
                            ])
                        }
                    >
                        <ButtonLink
                            to="/trending"
                            search={ { type: props.media } }
                            variant="line"
                            className="md:w-auto"
                            block
                        >
                            { props.media === 'movie' ? m.action_all_trending_movies_today() : m.action_all_trending_tv_today() }
                        </ButtonLink>
                    </div>
                ) }
            />
        </div>
    );
}
