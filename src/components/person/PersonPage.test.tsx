import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import { loadTrending } from '@/tmdb/lists.server';
import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import PersonPage from './PersonPage';
import { personQueries } from './personQueries';

// spec «Person page content». Дані — з фікстур через ті самі `load*`, що й на
// сервері (MSW), покладені в кеш під ключами `personQueries`.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
    stubResizeObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

async function renderPage(locale: Locale, patch: Partial<Person> = {}) {
    const url = `${ locale === 'uk' ? '/uk' : '' }/people/17288`;
    // `personQueries` бере мову з адреси — як сторінка.
    window.history.replaceState(null, '', url);

    const queries = personQueries(17288);
    const queryClient = new QueryClient();

    queryClient.setQueryData(queries.person.queryKey, { ...await loadPerson({ id: 17288, locale }), ...patch });
    queryClient.setQueryData(queries.trending.queryKey, await loadTrending({ type: 'person', time: 'day', page: 1, locale }));

    return renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <PersonPage id={ 17288 } />
        </QueryClientProvider>,
        url
    );
}

const sections = () => screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent);

describe('PersonPage', () => {
    test('sections in order', async () => {
        await renderPage('en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Michael Fassbender');
        expect(sections()).toEqual([ 'Biography', 'Filmography', 'Photo gallery', 'Trending today' ]);
    });

    test('in Ukrainian', async () => {
        await renderPage('uk');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Майкл Фассбендер');
        expect(sections()).toEqual([ 'Біографія', 'Фільмографія', 'Фотогалерея', 'У тренді сьогодні' ]);
    });

    test('a person without a biography, credits and photos has no empty sections', async () => {
        await renderPage('en', {
            biography: null,
            filmography: { cast: [], crew: [] },
            photos: []
        });

        expect(sections()).toEqual([ 'Trending today' ]);
        // Факти лишаються й без біографії.
        expect(screen.getAllByRole('term')[ 0 ]).toHaveTextContent('Birthday');
    });
});
