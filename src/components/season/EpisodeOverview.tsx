import SocialLinks from '@/components/details/SocialLinks';
import cn from '@/lib/cn';
import type { Episode } from '@/tmdb/schemas/tv';

import { episodeKeyCrew } from './episodeCrew';

type Props = {
    episode: Episode
};

// Таб Overview модалки епізоду (spec «Episode modal content»; D7; дошки
// EpisodeModal / MobileEpisodeModalOverview): опис 16 (mobile 14) / lh 1.6 →
// ключові посади рядком з переносом (dt 12/600 капсом, dd 14/700) → IMDb і
// Wikidata в новій вкладці. Порожнє не показується.
export default function EpisodeOverview(props: Props) {
    const keyCrew = episodeKeyCrew(props.episode.crew);

    return (
        <div className="flex flex-col gap-5">
            { props.episode.overview ? (
                <p
                    className={
                        cn([
                            'text-14 leading-[1.6] whitespace-pre-line text-text/80',
                            'md:text-16'
                        ])
                    }
                >
                    { props.episode.overview }
                </p>
            ) : null }
            { keyCrew.length > 0 ? (
                <dl className="flex flex-wrap gap-x-6 gap-y-3">
                    { keyCrew.map(entry => (
                        <div
                            key={ entry.label }
                            className="flex flex-col gap-1"
                        >
                            <dt className="text-12 font-semibold tracking-[0.06em] text-muted uppercase">{ entry.label }</dt>
                            <dd className="text-14 font-bold wrap-anywhere">{ entry.names }</dd>
                        </div>
                    )) }
                </dl>
            ) : null }
            <SocialLinks links={ props.episode.socialLinks } />
        </div>
    );
}
