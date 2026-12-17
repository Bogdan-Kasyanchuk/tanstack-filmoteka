import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { EpisodeCard as EpisodeCardData } from '@/tmdb/schemas/tv';

import EpisodeCard from './EpisodeCard';

type Props = {
    episodes: EpisodeCardData[]
};

// Перший ряд сітки епізодів (4 картки від lg) — над згином, кадри з
// `priority`. `FIRST_ROW` з cards/grid.ts (5) — для сітки постерів (D10).
export const EPISODE_FIRST_ROW = 4;

// Секція «Episodes» (page-season-episode-modal, D10; spec «Episodes grid»):
// заголовок і `<ol>` карток у порядку номерів — 2 колонки, `md:` 3, `lg:` 4
// (3 на 768 — Відхилення 5). Відступи з дошок: заголовок → 20 → сітка, gap
// 12/8 на mobile, 24 від md.
export default function EpisodeGrid(props: Props) {
    return (
        <section
            aria-labelledby="episodes"
            className="flex flex-col gap-5"
        >
            <SectionTitle id="episodes">{ m.section_episodes() }</SectionTitle>
            <ol
                className={
                    cn([
                        'grid grid-cols-2 gap-x-2 gap-y-3',
                        'md:grid-cols-3 md:gap-6',
                        'lg:grid-cols-4'
                    ])
                }
            >
                { props.episodes.map((episode, index) => (
                    <li key={ episode.key }>
                        <EpisodeCard
                            episode={ episode }
                            priority={ index < EPISODE_FIRST_ROW }
                        />
                    </li>
                )) }
            </ol>
        </section>
    );
}
