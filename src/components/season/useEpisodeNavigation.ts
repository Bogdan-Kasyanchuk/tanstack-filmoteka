import { type HistoryState, useLocation, useNavigate, useRouter, useSearch } from '@tanstack/react-router';

// Навігація модалки епізоду в історії (page-season-episode-modal, D2; spec
// «Episode modal address», «Episode modal navigation»). Адреса (`?episode`)
// каже, чи модалка відкрита; позначка в записі історії
// (`state.episodeFromSeason`, тип — `HistoryState` у src/router.tsx) — що її
// відкрила картка цієї ж сторінки.
//
// | Дія                   | Навігація                                       |
// |-----------------------|-------------------------------------------------|
// | картка епізоду        | push із позначкою                               |
// | «Previous» / «Next»   | replace, позначка переноситься                  |
// | закриття з позначкою  | `history.back()` — попередній запис і є сторінка |
// | закриття без позначки | replace на адресу без `episode`                 |
//
// Жодна навігація не гортає сторінку під модалкою (`resetScroll: false`).
// Хук не знає роуту: лише search і запис історії, тож `to: '.'`.
export function useEpisodeNavigation() {
    const search: { episode?: number } = useSearch({ strict: false });
    const location = useLocation();
    const router = useRouter();
    const navigate = useNavigate();
    const fromSeason = location.state.episodeFromSeason === true;

    const openOptions = (episode: number) => ({
        to: '.',
        search: (prev: Record<string, unknown>) => ({ ...prev, episode }),
        state: (prev: HistoryState) => ({ ...prev, episodeFromSeason: true }),
        resetScroll: false
    } as const);

    // Replace без `state` стер би позначку — крок переносить її з поточного запису.
    const stepOptions = (episode: number) => ({
        to: '.',
        search: (prev: Record<string, unknown>) => ({ ...prev, episode }),
        state: (prev: HistoryState) => ({ episodeFromSeason: prev.episodeFromSeason }),
        replace: true,
        resetScroll: false
    } as const);

    const close = () => {
        if (fromSeason) {
            router.history.back();

            return;
        }

        void navigate({
            to: '.',
            search: (prev: Record<string, unknown>) => {
                const { episode: _, ...rest } = prev;

                return rest;
            },
            replace: true,
            resetScroll: false
        });
    };

    return { episode: search.episode, openOptions, stepOptions, close };
}
