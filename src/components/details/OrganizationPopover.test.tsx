import { QueryClient, QueryClientProvider, queryOptions } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { OrganizationInput } from '@/tmdb/organization';
import { loadOrganization } from '@/tmdb/organization.server';

import { recordingTmdbHandler, tmdbPath } from '../../../tests/msw/tmdb';
import { server } from '../../../tests/setup';
import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';

import OrganizationCard from './OrganizationCard';

// spec «Networks and production companies»; page-movie-tv-details, D7.
// Popover API у jsdom немає: панель відкриває подія `toggle`, як її шле
// браузер. Esc, light dismiss і top layer — у Playwright.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

// Server fn без плагіна Start у Vitest не працює: дані — тим самим
// `loadOrganization`, що й на сервері, на фікстурах MSW.
vi.mock('@/tmdb/organization', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/organization')>();

    return {
        ...actual,
        organizationQueryOptions: (input: OrganizationInput) => queryOptions({
            ...actual.organizationQueryOptions(input),
            queryFn: () => loadOrganization(input)
        })
    };
});

const REGENCY = { id: 508, name: 'Regency Enterprises', logoPath: '/4sGWXoboEkWPphI6es6rTmqkCBh.png', country: 'United States' };

let requests: URL[];

beforeEach(() => {
    stubMatchMedia();
    stubResizeObserver();
    stubIntersectionObserver();
    requests = [];
    server.use(recordingTmdbHandler(requests));
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function renderCard() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    return render(
        <QueryClientProvider client={ queryClient }>
            <OrganizationCard
                kind="company"
                organization={ REGENCY }
            />
        </QueryClientProvider>
    );
}

function infoButton() {
    return screen.getByRole('button', { name: 'About Regency Enterprises' });
}

// Панель — за `popovertarget` кнопки: jsdom ховає `[popover]`, а схованому
// елементу RTL не рахує доступного імені.
function panel() {
    const element = document.getElementById(infoButton().getAttribute('popovertarget') ?? '');

    if (!element) {
        throw new Error('popover panel not found');
    }

    return element;
}

// Як браузер: показати чи сховати панель і надіслати `toggle`.
function toggle(newState: 'open' | 'closed') {
    const element = panel();
    const event = Object.assign(new Event('toggle'), {
        newState,
        oldState: newState === 'open' ? 'closed' : 'open'
    });

    act(() => {
        element.style.display = newState === 'open' ? 'flex' : '';
        element.dispatchEvent(event);
    });
}

describe('OrganizationPopover', () => {
    test('card — name, country and the "i" button targeting the panel; no request before opening', () => {
        renderCard();

        expect(screen.getByText('United States')).toBeInTheDocument();
        expect(infoButton()).toHaveAttribute('aria-expanded', 'false');
        expect(panel()).toHaveAttribute('popover', 'auto');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(requests).toHaveLength(0);
    });

    test('toggle open — one request, Regency Enterprises data, the button marked expanded', async () => {
        renderCard();
        toggle('open');

        expect(infoButton()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('dialog', { name: 'About Regency Enterprises' })).toHaveTextContent('Loading…');
        expect(await screen.findByText('West Hollywood, California, USA')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'http://www.newregency.com/' })).toHaveAttribute('target', '_blank');
        // Опису й материнської компанії у фікстурі немає — їх і не видно.
        expect(screen.queryByText('Parent company:')).toBeNull();
        expect(requests.map(tmdbPath)).toEqual([ 'company/508' ]);

        toggle('closed');

        expect(infoButton()).toHaveAttribute('aria-expanded', 'false');

        toggle('open');

        expect(screen.getByText('West Hollywood, California, USA')).toBeInTheDocument();
        expect(requests).toHaveLength(1);
    });

    test('error — a message and "Try again" that refetches', async () => {
        server.use(http.get('*/company/508', () => HttpResponse.json({}, { status: 500 })));
        renderCard();
        toggle('open');

        expect(await screen.findByText(/Couldn’t load data/)).toBeInTheDocument();

        server.resetHandlers();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findByText('West Hollywood, California, USA')).toBeInTheDocument();
    });

    test('no known fields — "Data not found"', async () => {
        server.use(http.get('*/company/508', () => HttpResponse.json({ id: 508, name: 'Regency Enterprises' })));
        renderCard();
        toggle('open');

        expect(await screen.findByText('Data not found')).toBeInTheDocument();
    });
});
