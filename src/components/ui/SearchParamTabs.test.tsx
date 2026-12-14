import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import SearchParamTabs from './SearchParamTabs';

// Requirement Filter tabs (specs/ui-kit; page-lists, D7).
//
// Сценарій «значення за замовчуванням — адреса без параметра» тут не
// перевіряється: його дає `stripSearchParams` справжнього роуту (D2), а
// роутер тесту — без роутів сторінок. Він — в e2e (tests/e2e/lists.spec.ts).

const MOVIE_LISTS = [
    { value: 'now_playing', label: 'Now playing' },
    { value: 'popular', label: 'Popular' },
    { value: 'top_rated', label: 'Top rated' },
    { value: 'upcoming', label: 'Upcoming' }
];

const TRENDING_TYPES = [
    { value: 'all', label: 'All' },
    { value: 'movie', label: 'Movies' },
    { value: 'tv', label: 'TV Shows' },
    { value: 'person', label: 'People' }
];

function renderTabs(url: string, props: { label: string, param: string, value: string, options: typeof MOVIE_LISTS }) {
    return renderAtUrl(
        <SearchParamTabs
            label={ props.label }
            param={ props.param }
            value={ props.value }
            options={ props.options }
        />,
        url
    );
}

const movieLists = (url: string, value: string) => renderTabs(url, { label: 'Movie lists', param: 'type', value, options: MOVIE_LISTS });

describe('SearchParamTabs', () => {
    test('is a group named by `label`', async () => {
        await movieLists('/movies', 'now_playing');

        const group = screen.getByRole('group', { name: 'Movie lists' });

        expect(within(group).getAllByRole('link')).toHaveLength(4);
    });

    test('switching drops `page` and keeps the address', async () => {
        await movieLists('/movies?type=popular&page=3', 'popular');

        expect(screen.getByRole('link', { name: 'Top rated' })).toHaveAttribute('href', '/movies?type=top_rated');
    });

    test('other search params are kept', async () => {
        await renderTabs('/trending?time=week&page=2', { label: 'Type', param: 'type', value: 'all', options: TRENDING_TYPES });

        expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute('href', '/trending?time=week&type=person');
    });

    test('the language prefix stays', async () => {
        await movieLists('/uk/movies', 'now_playing');

        expect(screen.getByRole('link', { name: 'Popular' })).toHaveAttribute('href', '/uk/movies?type=popular');
    });

    test('exactly one link is current: the one matching `value`', async () => {
        await movieLists('/movies?type=popular&page=3', 'popular');

        const current = screen.getAllByRole('link').filter(link => link.getAttribute('aria-current') === 'page');

        expect(current).toHaveLength(1);
        expect(current[ 0 ]).toHaveAccessibleName('Popular');
    });

    // Адреса без параметра: поточний — значення за замовчуванням, яке роут
    // передав у `value`. Активність `<Link>` тут не допомогла б: посилання на
    // `?type=now_playing` — не та сама адреса, що `/movies`.
    test('the current value is marked even when the address has no parameter', async () => {
        await movieLists('/movies', 'now_playing');

        expect(screen.getByRole('link', { name: 'Now playing' })).toHaveAttribute('aria-current', 'page');

        for (const name of [ 'Popular', 'Top rated', 'Upcoming' ]) {
            expect(screen.getByRole('link', { name })).not.toHaveAttribute('aria-current');
        }
    });
});
