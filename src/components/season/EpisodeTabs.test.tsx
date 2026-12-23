import { fireEvent, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import type { Episode } from '@/tmdb/schemas/tv';
import { loadEpisode } from '@/tmdb/tv.server';

import { renderAtUrl } from '../../../tests/unit/router';

import { type EpisodeTabId, episodeTabs } from './episodeTabList';
import EpisodeTabs from './EpisodeTabs';

// spec «Episode modal content»; page-season-episode-modal, D6–D8. Дані —
// «Pilot» з фікстур через `loadEpisode` (MSW), як на сервері; порожні таби й
// групи — на зрізах тієї ж фікстури (D13).

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const pilot = () => loadEpisode({ id: 1396, season: 1, episode: 1, locale: 'en' });

function Harness(props: { episode: Episode }) {
    const tabs = episodeTabs(props.episode);
    const [ selected, setSelected ] = useState<EpisodeTabId>(tabs[ 0 ]!.id);

    return (
        <EpisodeTabs
            episode={ props.episode }
            tabs={ tabs }
            selected={ selected }
            onSelect={ setSelected }
        />
    );
}

async function renderTabs(episode: Episode) {
    return renderAtUrl(<Harness episode={ episode } />, '/tv-shows/1396/season/1?episode=1');
}

function tab(name: RegExp) {
    return screen.getByRole('tab', { name });
}

function visiblePanel() {
    return screen.getByRole('tabpanel');
}

describe('EpisodeTabs', () => {
    test('Pilot: three tabs with counts, Overview selected, the other panels hidden', async () => {
        const episode = await pilot();

        await renderTabs(episode);

        const tablist = screen.getByRole('tablist', { name: 'Episode sections' });

        expect(within(tablist).getAllByRole('tab').map(item => item.textContent)).toEqual([
            'Overview',
            `Cast & crew${ episode.cast.length + 6 }`,
            'Media26'
        ]);
        expect(tab(/^Overview/)).toHaveAttribute('aria-selected', 'true');
        expect(tab(/^Overview/)).toHaveAttribute('tabindex', '0');
        expect(tab(/^Media/)).toHaveAttribute('tabindex', '-1');
        expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
        expect(visiblePanel()).toHaveAccessibleName('Overview');
        expect(document.querySelectorAll('[role=tabpanel][hidden]')).toHaveLength(2);
        expect(tablist.closest('[data-tabs]')).not.toBeNull();
    });

    test('arrow keys, Home and End move the selection and the focus', async () => {
        await renderTabs(await pilot());

        tab(/^Overview/).focus();
        fireEvent.keyDown(tab(/^Overview/), { key: 'ArrowRight' });

        expect(tab(/^Cast & crew/)).toHaveAttribute('aria-selected', 'true');
        expect(tab(/^Cast & crew/)).toHaveFocus();
        expect(visiblePanel()).toHaveAccessibleName(/^Cast & crew/);

        fireEvent.keyDown(tab(/^Cast & crew/), { key: 'End' });
        expect(tab(/^Media/)).toHaveFocus();

        fireEvent.keyDown(tab(/^Media/), { key: 'ArrowRight' });
        expect(tab(/^Overview/)).toHaveFocus();

        fireEvent.keyDown(tab(/^Overview/), { key: 'ArrowLeft' });
        expect(tab(/^Media/)).toHaveAttribute('aria-selected', 'true');

        fireEvent.keyDown(tab(/^Media/), { key: 'Home' });
        expect(tab(/^Overview/)).toHaveAttribute('aria-selected', 'true');
    });

    test('no stills and no videos — no Media tab', async () => {
        await renderTabs({ ...await pilot(), stills: [], videos: [] });

        expect(screen.queryByRole('tab', { name: /^Media/ })).toBeNull();
    });
});

describe('Overview', () => {
    test('the overview, key crew and links in a new tab', async () => {
        const episode = await pilot();

        await renderTabs(episode);

        const panel = visiblePanel();
        const terms = within(panel).getAllByRole('term').map(term => term.textContent);
        const definitions = within(panel).getAllByRole('definition').map(definition => definition.textContent);

        expect(panel).toHaveTextContent(episode.overview!);
        expect(terms).toEqual([ 'Directed by', 'Written by', 'Director of Photography' ]);
        expect(definitions).toEqual([ 'Vince Gilligan', 'Vince Gilligan', 'John Toll' ]);
        expect(within(panel).getByRole('link', { name: 'IMDb' })).toHaveAttribute('target', '_blank');
        expect(within(panel).getByRole('link', { name: 'Wikidata' })).toHaveAttribute('target', '_blank');
    });
});

describe('Cast & crew', () => {
    test('regular cast first, then guests marked Guest; crew one row per person', async () => {
        const episode = await pilot();
        const regulars = episode.cast.filter(member => !member.guest);

        await renderTabs(episode);
        fireEvent.click(tab(/^Cast & crew/));

        const [ cast, crew ] = within(visiblePanel()).getAllByRole('list');
        const castRows = within(cast!).getAllByRole('link');
        const firstGuest = castRows[ regulars.length ]!;

        expect(within(visiblePanel()).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([ 'Cast', 'Crew' ]);
        expect(castRows).toHaveLength(episode.cast.length);
        expect(castRows.slice(0, regulars.length).some(row => row.textContent?.includes('Guest'))).toBe(false);
        expect(firstGuest).toHaveTextContent(/· Guest$/);
        expect(castRows[ 0 ]).toHaveAttribute('href', `/people/${ regulars[ 0 ]!.id }`);
        expect(within(crew!).getAllByRole('link')).toHaveLength(6);
        expect(within(crew!).getByRole('link', { name: /Vince Gilligan/ })).toHaveTextContent('Director, Writer');
    });

    test('an empty group is left out', async () => {
        await renderTabs({ ...await pilot(), crew: [] });
        fireEvent.click(tab(/^Cast & crew/));

        expect(within(visiblePanel()).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([ 'Cast' ]);
    });
});

describe('Media', () => {
    test('stills and video previews; no player until a preview is activated', async () => {
        await renderTabs(await pilot());
        fireEvent.click(tab(/^Media/));

        const panel = visiblePanel();

        expect(within(panel).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([ 'Stills', 'Videos' ]);
        expect(panel.querySelectorAll('img[alt=""][sizes="(min-width: 768px) 178px, 50vw"]')).toHaveLength(12);
        expect(panel.querySelector('iframe')).toBeNull();
    });

    test('a preview plays in place, one video at a time; leaving the tab stops it', async () => {
        const episode = await pilot();
        const [ first, second ] = episode.videos;

        await renderTabs(episode);
        fireEvent.click(tab(/^Media/));

        const previews = within(visiblePanel()).getAllByRole('link', { name: /^Play / });
        const secondItem = previews[ 1 ]!.closest('li')!;

        fireEvent.click(previews[ 1 ]!);

        const player = within(secondItem).getByTitle(second!.name);

        expect(player.tagName).toBe('IFRAME');
        expect(player).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/${ second!.key }?autoplay=1&rel=0`);
        expect(player).toHaveFocus();
        expect(secondItem).toHaveTextContent(second!.name);

        fireEvent.click(previews[ 0 ]!);

        const players = visiblePanel().querySelectorAll('iframe');

        expect(players).toHaveLength(1);
        expect(players[ 0 ]).toHaveAttribute('title', first!.name);
        expect(within(secondItem).getByRole('link', { name: name => name.startsWith(`Play ${ second!.name } `) })).toBeInTheDocument();

        fireEvent.click(tab(/^Overview/));

        expect(document.querySelector('iframe')).toBeNull();
    });
});
