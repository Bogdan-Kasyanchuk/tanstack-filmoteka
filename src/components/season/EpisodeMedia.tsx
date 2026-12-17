import { useState } from 'react';

import TmdbImage from '@/components/ui/TmdbImage';
import VideoPreview from '@/components/ui/VideoPreview';
import cn from '@/lib/cn';
import { EPISODE_STILL_GRID_SIZES, EPISODE_VIDEO_GRID_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Episode } from '@/tmdb/schemas/tv';

import EpisodePanelTitle from './EpisodePanelTitle';

type Props = {
    stills: Episode[ 'stills' ],
    videos: Episode[ 'videos' ]
};

// Таб Media модалки епізоду (spec «Episode modal content»; D8, D10; дошки
// EpisodeModalMedia / MobileEpisodeModalMedia).
//
// - «Stills» — кадри 16:9, 4 в ряд від md і 2 на mobile; без дії (Відхилення 4),
//   тож і без hover. Декоративні: назва епізоду вже заголовок модалки.
// - «Videos» — прев'ю, 2 в ряд від md і 1 на mobile. Активоване прев'ю грає
//   на своєму місці (`playing`): інше прев'ю замінює ключ, і перший iframe
//   розмонтовується — одночасно грає одне відео.
// - Зупинку на табі й кроці дає власник: панель Media монтується лише
//   активною, з `key` епізоду; закриття розмонтовує всю модалку.
export default function EpisodeMedia(props: Props) {
    const [ playingKey, setPlayingKey ] = useState<string | null>(null);

    return (
        <div className="flex flex-col gap-5">
            { props.stills.length > 0 ? (
                <section className="flex flex-col gap-3">
                    <EpisodePanelTitle>{ m.section_stills() }</EpisodePanelTitle>
                    <ul
                        className={
                            cn([
                                'grid grid-cols-2 gap-3',
                                'md:grid-cols-4 md:gap-4'
                            ])
                        }
                    >
                        { props.stills.map(still => (
                            <li
                                key={ still.path }
                                className="aspect-video overflow-hidden rounded-12 border border-white/6 bg-panel"
                            >
                                <TmdbImage
                                    kind="still"
                                    path={ still.path }
                                    alt=""
                                    sizes={ EPISODE_STILL_GRID_SIZES }
                                    className="size-full object-cover"
                                />
                            </li>
                        )) }
                    </ul>
                </section>
            ) : null }
            { props.videos.length > 0 ? (
                <section className="flex flex-col gap-3">
                    <EpisodePanelTitle>{ m.section_videos() }</EpisodePanelTitle>
                    <ul
                        className={
                            cn([
                                'grid gap-3',
                                'md:grid-cols-2 md:gap-4'
                            ])
                        }
                    >
                        { props.videos.map(video => (
                            <li
                                key={ video.key }
                                className="flex min-w-0"
                            >
                                <VideoPreview
                                    video={ video }
                                    sizes={ EPISODE_VIDEO_GRID_SIZES }
                                    playing={ video.key === playingKey }
                                    onOpen={ () => {
                                        setPlayingKey(video.key);
                                    } }
                                />
                            </li>
                        )) }
                    </ul>
                </section>
            ) : null }
        </div>
    );
}
