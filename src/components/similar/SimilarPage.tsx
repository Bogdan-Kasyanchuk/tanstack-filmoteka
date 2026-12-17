import { useSuspenseQuery } from '@tanstack/react-query';

import CardGrid from '@/components/cards/CardGrid';
import { FIRST_ROW } from '@/components/cards/grid';
import MediaCard from '@/components/cards/MediaCard';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { CONTAINER } from '@/components/ui/classes';
import Pagination from '@/components/ui/Pagination';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Media } from '@/tmdb/schemas/cards';

import { similarQueries } from './similarQueries';
import SimilarTitleCard from './SimilarTitleCard';

type Props = {
    media: Media,
    id: number,
    page: number
};

// Розділ і заголовок за типом. Тексти — функції `m.*`: мова — в момент рендеру.
const SIMILAR = {
    movie: { section: () => m.nav_movies(), sectionTo: '/movies', detailsTo: '/movies/$id', title: () => m.section_similar_movies() },
    tv: { section: () => m.nav_tv_shows(), sectionTo: '/tv-shows', detailsTo: '/tv-shows/$id', title: () => m.section_similar_tv() }
} as const;

// Сторінка схожих фільмів і серіалів (page-similar, D1, D7; дошки Similar,
// SimilarTV, MobileSimilar, MobileSimilarTV). Роути відрізняються лише `media`.
//
// Обидва запити — з кешу, який наповнив `loader` (`similarQueries` — ті самі
// ключі), тож `useSuspenseQuery` тут не чекає. Деталі — той самий запис, що на
// сторінці деталей (O5).
//
// Без `ListLayout`: між крихтами й h1 стоїть картка тайтлу, підзаголовка
// немає, а h1 — розміру заголовка секції (48 / 42 / 32), не `PageHeading`.
// Крихти → 20 → картка → 40 → h1 → 20 → сітка → пагінація (32 / 20 — у ній).
export default function SimilarPage(props: Props) {
    const queries = similarQueries(props.media, props.id, props.page);
    const config = SIMILAR[ props.media ];

    const { data: details } = useSuspenseQuery(queries.details);
    const { data: similar } = useSuspenseQuery(queries.similar);

    return (
        <div className={ CONTAINER }>
            <div
                className={
                    cn([
                        'pt-4',
                        'md:pt-8'
                    ])
                }
            >
                <Breadcrumbs
                    items={ [
                        { label: config.section(), to: config.sectionTo },
                        { label: details.title, to: config.detailsTo, params: { id: props.id } },
                        { label: m.page_similar_title() }
                    ] }
                />
            </div>

            <div className="mt-5">
                <SimilarTitleCard details={ details } />
            </div>

            <SectionTitle
                as="h1"
                className="mt-10"
            >
                { config.title() }
            </SectionTitle>

            <div className="mt-5">
                <CardGrid
                    items={ similar.results }
                    render={ (card, index) => (
                        <MediaCard
                            card={ card }
                            sizes={ CARD_GRID_SIZES }
                            priority={ index < FIRST_ROW }
                        />
                    ) }
                    testId="similar-list"
                />
            </div>

            <Pagination
                page={ props.page }
                totalPages={ similar.totalPages }
            />
        </div>
    );
}
