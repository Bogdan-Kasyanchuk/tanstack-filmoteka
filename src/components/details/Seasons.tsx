import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { TvDetails } from '@/tmdb/schemas/media';

import DetailsSection from './DetailsSection';
import { orderSeasons } from './orderSeasons';
import SeasonCard from './SeasonCard';

type Props = {
    details: TvDetails
};

// Seasons серіалу (spec «Seasons»; D11): Specials — останнім. Сітка 4 на
// 1440 (gap 24), стовпчик на mobile (gap 12); між ними — 2 і 3 колонки, бо
// дошок для проміжних ширин немає, а картка з постером 95 вужчою не влазить.
export default function Seasons(props: Props) {
    return (
        <DetailsSection
            id="seasons"
            title={ m.section_seasons() }
        >
            <ul
                className={
                    cn([
                        'grid gap-3',
                        'md:grid-cols-2 md:gap-6',
                        'lg:grid-cols-3',
                        'xl:grid-cols-4'
                    ])
                }
            >
                { orderSeasons(props.details.seasons).map(season => (
                    <li
                        key={ season.seasonNumber }
                        className="flex"
                    >
                        <SeasonCard
                            showId={ props.details.id }
                            season={ season }
                        />
                    </li>
                )) }
            </ul>
        </DetailsSection>
    );
}
