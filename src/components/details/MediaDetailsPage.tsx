import { useInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';

import SectionTabs from '@/components/ui/SectionTabs';
import { m } from '@/paraglide/messages';
import type { Media } from '@/tmdb/schemas/cards';

import Cast from './Cast';
import Crew from './Crew';
import DetailsHero from './DetailsHero';
import { detailsQueries } from './detailsQueries';
import Organizations from './Organizations';
import Overview from './Overview';
import Recommendations from './Recommendations';
import Reviews from './Reviews';
import Seasons from './Seasons';
import { detailsSections } from './sections';
import TrendingToday from './TrendingToday';
import VideoDialog from './VideoDialog';
import Videos from './Videos';
import { visibleReviews } from './visibleReviews';

type Props = {
    media: Media,
    id: number
};

// Сторінка фільму чи серіалу (spec «Details page content»; D13). Порядок
// частин — зі spec; частина без даних не рендериться, і її таба теж немає:
// таби й секції будуються з тих самих умов (`detailsSections`).
//
// Відео-модалка одна на сторінку: «Watch trailer» відкриває перше відео,
// прев'ю — своє (D6). Стан — не в адресі (Non-Goals).
export default function MediaDetailsPage(props: Props) {
    const queries = detailsQueries(props.media, props.id);
    const { data: details } = useSuspenseQuery(queries.details);
    // Відгуки поклав `loader` (D2), тож на сервері й при переході вони вже є,
    // і «завантаження» немає. Помилка чи самі порожні відгуки — ні секції,
    // ні пункту табу: обидва з однієї умови.
    const reviews = useInfiniteQuery(queries.reviews);
    const hasReviews = reviews.isSuccess && visibleReviews(reviews.data).length > 0;
    const [ openVideo, setOpenVideo ] = useState<number | null>(null);
    const tv = details.media === 'tv' ? details : null;
    const sections = detailsSections(details, hasReviews ? reviews.data.pages[ 0 ]!.totalResults : null);

    return (
        <>
            <DetailsHero
                details={ details }
                onWatchTrailer={ () => {
                    setOpenVideo(0);
                } }
            />
            <Overview details={ details } />
            { sections.length > 0 ? (
                <SectionTabs
                    sections={ sections }
                    className="mt-10"
                />
            ) : null }
            <div className="flex flex-col gap-10 pt-5">
                { tv && tv.seasons.length > 0 ? <Seasons details={ tv } /> : null }
                { details.cast.length > 0 ? <Cast cast={ details.cast } /> : null }
                { details.crew.length > 0 ? <Crew crew={ details.crew } /> : null }
                { details.videos.length > 0 ? (
                    <Videos
                        videos={ details.videos }
                        onOpen={ setOpenVideo }
                    />
                ) : null }
                { tv && tv.networks.length > 0 ? (
                    <Organizations
                        id="networks"
                        title={ m.section_networks() }
                        kind="network"
                        organizations={ tv.networks }
                    />
                ) : null }
                { details.productionCompanies.length > 0 ? (
                    <Organizations
                        id="companies"
                        title={ m.section_production_companies() }
                        kind="company"
                        organizations={ details.productionCompanies }
                    />
                ) : null }
                { details.recommendations.results.length > 0 ? (
                    <Recommendations
                        media={ props.media }
                        id={ props.id }
                    />
                ) : null }
                { hasReviews ? (
                    // Ключ — тайтл: перехід на інший фільм скидає «Load more» відгуків.
                    <Reviews
                        key={ `${ props.media }-${ props.id }` }
                        media={ props.media }
                        id={ props.id }
                    />
                ) : null }
                <TrendingToday
                    media={ props.media }
                    id={ props.id }
                />
            </div>
            <VideoDialog
                videos={ details.videos }
                openIndex={ openVideo }
                onIndexChange={ setOpenVideo }
                onClose={ () => {
                    setOpenVideo(null);
                } }
            />
        </>
    );
}
