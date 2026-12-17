import { m } from '@/paraglide/messages';
import type { Episode } from '@/tmdb/schemas/tv';

import { episodeCrewRows, episodeKeyCrew } from './episodeCrew';

export type EpisodeTabId = 'overview' | 'people' | 'media';

export type EpisodeTab = {
    id: EpisodeTabId,
    label: string,
    // лічильник біля підпису (`dim`); в Overview його немає
    count: number | null
};

type EpisodeContent = Pick<Episode, 'overview' | 'crew' | 'cast' | 'stills' | 'videos' | 'socialLinks'>;

// Таби модалки епізоду (page-season-episode-modal, D6), з тих самих умов, що
// й рендер панелей. Порожній таб не повертається: перший у списку — той, що
// відкривається. Лічильники: Cast & crew — рядки Cast і Crew, Media — кадри
// й відео.
export function episodeTabs(episode: EpisodeContent): EpisodeTab[] {
    const tabs: EpisodeTab[] = [];
    const people = episode.cast.length + episodeCrewRows(episode.crew).length;
    const media = episode.stills.length + episode.videos.length;

    if (episode.overview || episodeKeyCrew(episode.crew).length > 0 || episode.socialLinks.length > 0) {
        tabs.push({ id: 'overview', label: m.section_overview(), count: null });
    }

    if (people > 0) {
        tabs.push({ id: 'people', label: m.tab_cast_crew(), count: people });
    }

    if (media > 0) {
        tabs.push({ id: 'media', label: m.tab_media(), count: media });
    }

    return tabs;
}
