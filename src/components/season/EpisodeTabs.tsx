import { useHydrated } from '@tanstack/react-router';
import { type KeyboardEvent, useId } from 'react';

import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { Episode } from '@/tmdb/schemas/tv';

import EpisodeMedia from './EpisodeMedia';
import EpisodeOverview from './EpisodeOverview';
import EpisodePeople from './EpisodePeople';
import type { EpisodeTab, EpisodeTabId } from './episodeTabList';

type Props = {
    episode: Episode,
    // `episodeTabs(episode)` — лише таби з вмістом
    tabs: EpisodeTab[],
    // обраний; власник гарантує, що він є серед `tabs`
    selected: EpisodeTabId,
    onSelect: (id: EpisodeTabId) => void
};

// Клавіші tablist за APG: ←/→ по колу, Home/End — крайні.
const STEP: Record<string, (index: number, total: number) => number> = {
    ArrowRight: (index, total) => (index + 1) % total,
    ArrowLeft: (index, total) => (index - 1 + total) % total,
    Home: () => 0,
    End: (_, total) => total - 1
};

// Таби модалки епізоду (spec «Episode modal content»; D6; дошки EpisodeModal*).
//
// - ARIA tabs: `role="tablist"` з іменем, кнопки `role="tab"` з
//   `aria-selected` і roving `tabIndex` (у Tab-порядку лише обраний),
//   стрілки й Home/End переводять вибір і фокус; панелі `role="tabpanel"`,
//   неактивні — з `hidden`.
// - Вигляд дошки: 16/700 у ряд, gap 28 (mobile 24), лінія знизу; обраний —
//   білий з лінією лампи впритул над нею, як у табах секцій деталей,
//   лічильник `dim`. Ряд гортається вбік з `edge-fade` (mobile); він виходить
//   у падінги модалки (`-mx-5 px-5`), а лінія лишається на ширині вмісту.
// - Без JS (`data-tabs` + `NO_SCRIPT_CSS`, D5) список табів сховано, а всі
//   панелі видно підряд з їхніми заголовками.
// - Media — лише в активній панелі після гідратації: перемикання таба
//   розмонтовує програвач, і відео зупиняється (D8). `key` — епізод: крок
//   скидає програвач теж. До гідратації (і без JS) Media є завжди — iframe
//   там не буває.
export default function EpisodeTabs(props: Props) {
    const id = useId();
    const hydrated = useHydrated();
    const tabId = (tab: EpisodeTabId) => `${ id }-tab-${ tab }`;
    const panelId = (tab: EpisodeTabId) => `${ id }-panel-${ tab }`;

    const onKeyDown = (event: KeyboardEvent) => {
        const step = STEP[ event.key ];
        const index = props.tabs.findIndex(tab => tab.id === props.selected);

        if (!step || index < 0) {
            return;
        }

        event.preventDefault();

        const next = props.tabs[ step(index, props.tabs.length) ]!;

        props.onSelect(next.id);
        document.getElementById(tabId(next.id))?.focus();
    };

    const panel = (tab: EpisodeTabId) => {
        switch (tab) {
            case 'overview':
                return <EpisodeOverview episode={ props.episode } />;
            case 'people':
                return (
                    <EpisodePeople
                        cast={ props.episode.cast }
                        crew={ props.episode.crew }
                    />
                );
            case 'media':
                return !hydrated || props.selected === 'media' ? (
                    <EpisodeMedia
                        key={ props.episode.number }
                        stills={ props.episode.stills }
                        videos={ props.episode.videos }
                    />
                ) : null;
        }
    };

    if (props.tabs.length === 0) {
        return null;
    }

    return (
        <div
            data-tabs=""
            className="flex flex-col gap-5"
        >
            <div
                role="tablist"
                aria-label={ m.a11y_episode_sections() }
                className="border-b border-white/8"
                onKeyDown={ onKeyDown }
            >
                <div
                    className={
                        cn([
                            '-mx-5 flex gap-6 overflow-x-auto scrollbar-none px-5 edge-fade',
                            'md:gap-7 md:mask-none'
                        ])
                    }
                >
                    { props.tabs.map(tab => {
                        const selected = tab.id === props.selected;

                        return (
                            <button
                                key={ tab.id }
                                id={ tabId(tab.id) }
                                type="button"
                                role="tab"
                                aria-selected={ selected }
                                aria-controls={ panelId(tab.id) }
                                tabIndex={ selected ? 0 : -1 }
                                className={
                                    cn(
                                        'flex h-10 shrink-0 items-center gap-1.5 border-b-2 px-1 text-16 font-bold whitespace-nowrap transition-colors hover:text-white focus-visible:-outline-offset-2',
                                        selected ? 'border-lamp text-white' : 'border-transparent text-muted'
                                    )
                                }
                                onClick={ () => {
                                    props.onSelect(tab.id);
                                } }
                            >
                                { tab.label }
                                { tab.count !== null ? (
                                    <span className="text-dim">{ tab.count }</span>
                                ) : null }
                            </button>
                        );
                    }) }
                </div>
            </div>
            { props.tabs.map(tab => (
                <div
                    key={ tab.id }
                    id={ panelId(tab.id) }
                    role="tabpanel"
                    aria-labelledby={ tabId(tab.id) }
                    tabIndex={ 0 }
                    hidden={ tab.id !== props.selected }
                    className="rounded-12 focus-visible:outline-offset-4"
                >
                    { panel(tab.id) }
                </div>
            )) }
        </div>
    );
}
