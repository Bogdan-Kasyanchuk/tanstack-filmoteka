import CardGrid from '@/components/cards/CardGrid';
import { FIRST_ROW } from '@/components/cards/grid';
import MultiCard from '@/components/cards/MultiCard';
import ButtonLink from '@/components/ui/ButtonLink';
import Pagination from '@/components/ui/Pagination';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Card, Page } from '@/tmdb/schemas/cards';

import SearchNotice from './SearchNotice';

type Props = {
    query: string,
    page: number,
    data: Page<Card>
};

// Результати пошуку (spec «Search page content», «Nothing found»; дошки Search /
// SearchEmpty): заголовок із запитом → 20 → змішана сітка → пагінація.
// «Clear search» прибирає лише запит: тип і Adult лишаються.
export default function SearchResults(props: Props) {
    return (
        <>
            <SectionTitle className="mb-5 wrap-anywhere">{ m.section_search_results({ query: props.query }) }</SectionTitle>
            { props.data.results.length === 0 ? (
                <SearchNotice
                    title={ m.status_nothing_found() }
                    description={ m.status_nothing_found_description() }
                    action={
                        <ButtonLink
                            to="/search"
                            search={ prev => ({ ...prev, query: undefined, page: undefined }) }
                            variant="line"
                            className={
                                cn([
                                    'w-full',
                                    'md:w-auto'
                                ])
                            }
                        >
                            { m.a11y_clear_search() }
                        </ButtonLink>
                    }
                />
            ) : (
                <CardGrid
                    items={ props.data.results }
                    render={ (card, index) => (
                        <MultiCard
                            card={ card }
                            sizes={ CARD_GRID_SIZES }
                            priority={ index < FIRST_ROW }
                        />
                    ) }
                    testId="search-results"
                />
            ) }
            <Pagination
                page={ props.page }
                totalPages={ props.data.totalPages }
            />
        </>
    );
}
