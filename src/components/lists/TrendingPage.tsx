import CardGrid from '@/components/cards/CardGrid';
import { FIRST_ROW } from '@/components/cards/grid';
import MultiCard from '@/components/cards/MultiCard';
import SearchParamTabs from '@/components/ui/SearchParamTabs';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { TrendingTime, TrendingType } from '@/tmdb/lists';
import type { Card, Page } from '@/tmdb/schemas/cards';

import ListLayout from './ListLayout';
import { TRENDING_LISTS } from './trendingLists';

// Сторінка Trending (page-lists, D1, D8): дві групи фільтрів (період і тип)
// і змішана сітка — `MultiCard` на кожен запис. Ключ картки — `card.key`
// (`movie-550`, `tv-550`): фільм і серіал з однаковим id не злипаються (баг 3.1).

type Props = {
    time: TrendingTime,
    type: TrendingType,
    page: number,
    data: Page<Card>
};

export default function TrendingPage(props: Props) {
    return (
        <ListLayout
            section={ m.page_trending_title() }
            description={ TRENDING_LISTS.descriptions[ props.time ]() }
            filters={
                <>
                    <SearchParamTabs
                        label={ m.a11y_period() }
                        param="time"
                        value={ props.time }
                        options={ TRENDING_LISTS.times.map(time => ({ value: time, label: TRENDING_LISTS.timeLabels[ time ]() })) }
                    />
                    <SearchParamTabs
                        label={ m.a11y_media_type() }
                        param="type"
                        value={ props.type }
                        options={ TRENDING_LISTS.types.map(type => ({ value: type, label: TRENDING_LISTS.typeLabels[ type ]() })) }
                    />
                </>
            }
            page={ props.page }
            totalPages={ props.data.totalPages }
        >
            <CardGrid
                items={ props.data.results }
                render={ (card, index) => (
                    <MultiCard
                        card={ card }
                        sizes={ CARD_GRID_SIZES }
                        priority={ index < FIRST_ROW }
                    />
                ) }
                testId="trending-list"
            />
        </ListLayout>
    );
}
