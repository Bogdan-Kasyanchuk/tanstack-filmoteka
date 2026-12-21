import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import PersonHero from './PersonHero';

// spec «Person hero»; page-person, D2. Дані — Michael Fassbender з фікстур через
// `loadPerson` (MSW), як на сервері.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

async function renderHero(locale: Locale, patch: Partial<Person> = {}) {
    const person = { ...await loadPerson({ id: 17288, locale }), ...patch };

    return renderAtUrl(<PersonHero person={ person } />, `${ PREFIX[ locale ] }/people/17288`);
}

function badges() {
    return [ ...document.querySelectorAll('[data-tone]') ].map(badge => badge.textContent);
}

describe('PersonHero', () => {
    test('crumbs, the department badge, h1 and social links', async () => {
        await renderHero('en');

        const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });

        expect(within(crumbs).getByRole('link', { name: 'People' })).toHaveAttribute('href', '/people');
        expect(within(crumbs).getAllByRole('listitem').at(-1)).toHaveTextContent('Michael Fassbender');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Michael Fassbender');
        expect(badges()).toEqual([ 'Acting' ]);
        expect(screen.getByRole('link', { name: 'IMDb' })).toHaveAttribute('target', '_blank');
        expect(screen.getByRole('link', { name: 'Wikidata' })).toBeInTheDocument();
    });

    test('in Ukrainian: the section link and the department', async () => {
        await renderHero('uk');

        expect(within(screen.getByRole('navigation')).getByRole('link', { name: 'Персони' })).toHaveAttribute('href', '/uk/people');
        expect(badges()).toEqual([ 'Акторська гра' ]);
    });

    test('an adult profile is marked', async () => {
        await renderHero('en', { adult: true });

        expect(badges()).toEqual([ 'Acting', '18+' ]);
    });

    test('TikTok and YouTube are among the social links', async () => {
        await renderHero('en', {
            socialLinks: [
                { provider: 'tiktok', url: 'https://www.tiktok.com/@someone' },
                { provider: 'youtube', url: 'https://www.youtube.com/someone' }
            ]
        });

        expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', 'https://www.tiktok.com/@someone');
        expect(screen.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/someone');
    });

    // Фон і фото — декор: доступних імен у них немає.
    test('the photo and the background are decorative', async () => {
        await renderHero('en');

        expect(screen.queryAllByRole('img')).toHaveLength(0);
        expect(document.querySelectorAll('img[alt=""]')).toHaveLength(2);
    });

    test('no photo — hidden initials and no image at all', async () => {
        await renderHero('en', { profilePath: null });

        expect(document.querySelector('img')).toBeNull();
        expect(document.querySelector('.hero-shade')).toBeNull();
        expect(screen.getByText('MF')).toHaveAttribute('aria-hidden', 'true');
    });

    test('unknown department and social links leave no empty elements', async () => {
        await renderHero('en', { department: null, socialLinks: [] });

        const section = document.querySelector('section')!;

        expect(badges()).toEqual([]);
        expect([ ...section.querySelectorAll('div:empty') ].filter(element => !element.closest('[aria-hidden]'))).toEqual([]);
        expect(section.querySelectorAll('ul')).toHaveLength(0);
    });
});
