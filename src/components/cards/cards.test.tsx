import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { formatScore } from '@/lib/format';
import { card, mediaCard, pageOf, personCard } from '@/tmdb/schemas/cards';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { renderAtUrl } from '../../../tests/unit/router';

import CardGrid from './CardGrid';
import CardGridSkeleton from './CardGridSkeleton';
import MediaCard from './MediaCard';
import MultiCard from './MultiCard';
import PersonCard from './PersonCard';
import PersonTile from './PersonTile';

// Requirements Media card, Person cards, Mixed lists, Card grid (specs/ui-kit;
// app-shell-design-system, D7). Картки — з фікстур TMDB через схеми; випадки
// «без постера / дати / голосів» — правкою сирої відповіді перед схемою.

type Raw = { results: Record<string, unknown>[] };

const SIZES = '100vw';

function movie(locale: 'en' | 'uk' = 'en', patch: Record<string, unknown> = {}) {
    const raw = readFixture(`movie-popular.${ locale }.json`) as Raw;
    const index = raw.results.findIndex(item => item.id === 1368337);

    Object.assign(raw.results[ index ]!, patch);

    return pageOf(mediaCard('movie')).parse(raw).results[ index ]!;
}

function show(patch: Record<string, unknown> = {}) {
    const raw = readFixture('tv-popular.en.json') as Raw;

    Object.assign(raw.results[ 0 ]!, patch);

    return pageOf(mediaCard('tv')).parse(raw).results[ 0 ]!;
}

function person(locale: 'en' | 'uk' = 'en', patch: Record<string, unknown> = {}) {
    const raw = readFixture(`person-popular.${ locale }.json`) as Raw;

    Object.assign(raw.results[ 0 ]!, patch);

    return pageOf(personCard).parse(raw).results[ 0 ]!;
}

// Доступне ім'я єдиного посилання на сторінці.
function linkName() {
    let name = '';

    screen.getByRole('link', {
        name: accessibleName => {
            name = accessibleName;

            return true;
        }
    });

    return name;
}

const count = (text: string, part: string) => text.split(part).length - 1;

describe('MediaCard', () => {
    test('one link to the movie with title, type · year and a named rating', async () => {
        const item = movie();
        const { container } = await renderAtUrl(<MediaCard
            card={ item }
            sizes={ SIZES }
        />, '/');

        expect(item.title).toBe('The Odyssey');
        expect(screen.getByRole('link')).toHaveAttribute('href', `/movies/${ item.id }`);
        expect(screen.getByText('Movie · 2026')).toBeInTheDocument();
        expect(count(linkName(), 'The Odyssey')).toBe(1);
        expect(linkName()).toContain(`Rating ${ formatScore(item.score, 'en') }`);
        expect(formatScore(item.score, 'en')).toBe('8.0');
        // Постер не дублює назву в імені (баг 9.3, Відхилення 1).
        expect(container.querySelector('img')).toHaveAttribute('alt', '');
    });

    test('in Ukrainian: /uk link, «Фільм · 2026», «8,0»', async () => {
        const item = movie('uk');

        await renderAtUrl(<MediaCard
            card={ item }
            sizes={ SIZES }
        />, '/uk');

        expect(screen.getByRole('link')).toHaveAttribute('href', `/uk/movies/${ item.id }`);
        expect(screen.getByText('Фільм · 2026')).toBeInTheDocument();
        expect(linkName()).toContain('Оцінка 8,0');
    });

    test('a show without votes and date: no rating, «TV» without a year', async () => {
        const item = show({ vote_count: 0, vote_average: 0, first_air_date: '' });

        await renderAtUrl(<MediaCard
            card={ item }
            sizes={ SIZES }
        />, '/');

        expect(screen.getByRole('link')).toHaveAttribute('href', `/tv-shows/${ item.id }`);
        expect(screen.getByText(/^TV$/)).toBeInTheDocument();
        expect(linkName()).not.toContain('Rating');
    });

    test('adult content has an 18+ badge', async () => {
        await renderAtUrl(<MediaCard
            card={ movie('en', { adult: true }) }
            sizes={ SIZES }
        />, '/');

        expect(screen.getByText('18+')).toHaveAttribute('data-tone', 'adult');
    });

    test('no poster: a placeholder with the title, no image, the title named once', async () => {
        const { container } = await renderAtUrl(<MediaCard
            card={ movie('en', { poster_path: null }) }
            sizes={ SIZES }
        />, '/');

        expect(container.querySelector('img')).toBeNull();
        expect(screen.getAllByText('The Odyssey')).toHaveLength(2);
        expect(count(linkName(), 'The Odyssey')).toBe(1);
    });

    test('never shows popularity', async () => {
        const { container } = await renderAtUrl(<MediaCard
            card={ movie() }
            sizes={ SIZES }
        />, '/');

        expect(container).not.toHaveTextContent(/popularity/i);
    });
});

describe('PersonCard', () => {
    test('in Ukrainian: «Персона · Акторська гра», /uk link', async () => {
        const item = person('uk');

        await renderAtUrl(<PersonCard
            card={ item }
            sizes={ SIZES }
        />, '/uk');

        expect(item.department).toBe('Acting');
        expect(screen.getByRole('link')).toHaveAttribute('href', `/uk/people/${ item.id }`);
        expect(screen.getByText('Персона · Акторська гра')).toBeInTheDocument();
        expect(count(linkName(), item.name)).toBe(1);
    });

    test('initials without a photo, the name in the accessible name once', async () => {
        const { container } = await renderAtUrl(
            <PersonCard
                card={ person('en', { name: 'Benedict Cumberbatch', profile_path: null }) }
                sizes={ SIZES }
            />,
            '/'
        );

        expect(container.querySelector('img')).toBeNull();
        expect(screen.getByText('BC')).toHaveAttribute('aria-hidden', 'true');
        expect(count(linkName(), 'Benedict Cumberbatch')).toBe(1);
    });
});

describe('PersonTile', () => {
    test('a link to the person with the subtitle from the page', async () => {
        const item = person();

        await renderAtUrl(<PersonTile
            person={ item }
            subtitle="as Odysseus"
            sizes={ SIZES }
        />, '/uk');

        expect(screen.getByRole('link')).toHaveAttribute('href', `/uk/people/${ item.id }`);
        expect(screen.getByText('as Odysseus')).toBeInTheDocument();
        expect(count(linkName(), item.name)).toBe(1);
    });

    // Сценарій «Person card in a row» (page-home): фото 2:3, р12, як постер.
    test('a photo of 2:3 with the name and the department under it', async () => {
        const item = person();

        const { container } = await renderAtUrl(<PersonTile
            person={ item }
            subtitle="Acting"
            sizes={ SIZES }
        />, '/');

        const frame = container.querySelector('img')?.parentElement;

        expect(frame).toHaveClass('aspect-2/3', 'rounded-12', 'shadow-poster');
        expect(frame).not.toHaveClass('aspect-3/4');
        expect(linkName()).toBe(`${ item.name } Acting`);
    });

    // Рамка лампи на hover з'являється плавно: вона є завжди, прозора, а
    // перехід — на колір рамки й тінь (стиль `outline` не анімується).
    test('the hover frame fades in: a transparent outline with a transition', async () => {
        const { container } = await renderAtUrl(<PersonTile
            person={ person() }
            subtitle="Acting"
            sizes={ SIZES }
        />, '/');

        const frame = container.querySelector('img')?.parentElement;

        expect(frame).toHaveClass('outline-2', 'outline-transparent', 'transition-[box-shadow,outline-color]', 'group-hover:outline-lamp');
        expect(frame).not.toHaveClass('group-hover:outline-2');
    });

    test('initials without a photo', async () => {
        await renderAtUrl(<PersonTile
            person={ person('en', { name: 'Hoyeon', profile_path: null }) }
            subtitle="Acting"
            sizes={ SIZES }
        />, '/');

        expect(screen.getByText('H')).toHaveAttribute('aria-hidden', 'true');
    });
});

describe('MultiCard', () => {
    const mixed = () => pageOf(card).parse(readFixture('trending-all-day.en.json')).results;

    test('each entry is a card of its own type linking to its own page', async () => {
        const movieItem = mixed().find(item => item.media === 'movie')!;
        const showItem = mixed().find(item => item.media === 'tv')!;
        const personItem = person();

        await renderAtUrl(
            <ul>
                <li><MultiCard
                    card={ movieItem }
                    sizes={ SIZES }
                /></li>
                <li><MultiCard
                    card={ showItem }
                    sizes={ SIZES }
                /></li>
                <li><MultiCard
                    card={ personItem }
                    sizes={ SIZES }
                /></li>
            </ul>,
            '/'
        );

        const hrefs = screen.getAllByRole('link').map(link => link.getAttribute('href'));

        expect(hrefs).toEqual([ `/movies/${ movieItem.id }`, `/tv-shows/${ showItem.id }`, `/people/${ personItem.id }` ]);
        expect(screen.getByText(/^Movie/)).toBeInTheDocument();
        expect(screen.getByText(/^TV/)).toBeInTheDocument();
        expect(screen.getByText(/^Person · /)).toBeInTheDocument();
    });

    test('a movie and a show with the same id are different cards', async () => {
        const raw = readFixture('trending-all-day.en.json') as { results: { id: number, media_type: string }[] };
        const movieRaw = raw.results.find(item => item.media_type === 'movie')!;

        raw.results.find(item => item.media_type === 'tv')!.id = movieRaw.id;

        const items = pageOf(card).parse(raw).results.filter(item => item.id === movieRaw.id);

        await renderAtUrl(<CardGrid
            items={ items }
            render={ item => (<MultiCard
                card={ item }
                sizes={ SIZES }
            />) }
        />, '/');

        expect(screen.getAllByRole('link').map(link => link.getAttribute('href')))
            .toEqual([ `/movies/${ movieRaw.id }`, `/tv-shows/${ movieRaw.id }` ]);
    });
});

describe('CardGrid', () => {
    test('a list with an item per card', async () => {
        const items = pageOf(mediaCard('movie')).parse(readFixture('movie-popular.en.json')).results;

        await renderAtUrl(
            <CardGrid
                items={ items }
                render={ item => (<MediaCard
                    card={ item }
                    sizes={ SIZES }
                />) }
                testId="popular-movies"
            />,
            '/'
        );

        expect(screen.getByTestId('popular-movies').tagName).toBe('UL');
        expect(screen.getAllByRole('listitem')).toHaveLength(items.length);
    });

    test('the skeleton is hidden from assistive technology', async () => {
        const { container } = await renderAtUrl(<CardGridSkeleton count={ 5 } />, '/');

        expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
        expect(container.querySelectorAll('li')).toHaveLength(5);
    });
});
