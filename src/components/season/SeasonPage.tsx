import { useSuspenseQuery } from '@tanstack/react-query';

import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';

import EpisodeDialog from './EpisodeDialog';
import EpisodeGrid from './EpisodeGrid';
import SeasonHero from './SeasonHero';
import { seasonQueries } from './seasonQueries';

type Props = {
    id: number,
    season: number,
    // `?episode` з адреси: є — модалка відкрита
    episode?: number
};

// Сторінка сезону (page-season-episode-modal, D10; spec season-page): hero →
// «Episodes» → модалка епізоду, лише коли він є в адресі. Без `episode`
// `<dialog>` у DOM немає зовсім. Дані — з кешу, який наповнив `loader`.
export default function SeasonPage(props: Props) {
    const { data: season } = useSuspenseQuery(seasonQueries(props.id, props.season).season);

    return (
        <>
            <SeasonHero season={ season } />
            <div className={ cn(CONTAINER, 'mt-5') }>
                <EpisodeGrid episodes={ season.episodes } />
            </div>
            { props.episode === undefined ? null : (
                <EpisodeDialog
                    season={ season }
                    episode={ props.episode }
                />
            ) }
        </>
    );
}
