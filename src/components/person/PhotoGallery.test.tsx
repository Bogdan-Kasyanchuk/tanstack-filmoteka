import { RouterProvider } from '@tanstack/react-router';
import { fireEvent, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';
import type { Photo } from '@/tmdb/schemas/details';

import { renderAtUrl } from '../../../tests/unit/router';

import GalleryPhoto from './GalleryPhoto';
import PhotoGallery from './PhotoGallery';
import PhotoRing from './PhotoRing';
import PhotoRow from './PhotoRow';

// spec «Photo gallery», «Photo ring controls»; page-person, D5, D6. На якій
// ширині що видно — e2e: розкладки й медіа-запитів jsdom не рахує.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const NAME = 'Michael Fassbender';

let photos: Photo[];

beforeAll(async () => {
    ({ photos } = await loadPerson({ id: 17288, locale: 'en' }));
});

const rated = () => photos.find(photo => photo.score !== null)!;
const unrated = () => photos.find(photo => photo.score === null)!;

describe('GalleryPhoto', () => {
    test('the score and the votes of the photo', async () => {
        await renderAtUrl(<GalleryPhoto
            photo={ { ...rated(), score: 5.4, voteCount: 12 } }
            alt="Photo"
            sizes="100px"
        />, '/people/17288');

        expect([ ...document.querySelectorAll('[data-tone]') ].map(badge => badge.textContent)).toEqual([ 'Rating 5.4', '12 votes' ]);
    });

    test('no votes — no badges and no «0»', async () => {
        const { container } = await renderAtUrl(<GalleryPhoto
            photo={ unrated() }
            alt="Photo"
            sizes="100px"
        />, '/people/17288');

        expect(document.querySelector('[data-tone]')).toBeNull();
        expect(container).toHaveTextContent(/^$/);
    });
});

describe('PhotoRow', () => {
    test('every photo is named by the person and its number', async () => {
        await renderAtUrl(<PhotoRow
            photos={ photos.slice(0, 3) }
            name={ NAME }
        />, '/people/17288');

        expect(screen.getAllByRole('img').map(img => img.getAttribute('alt')))
            .toEqual([ 'Michael Fassbender, photo 1', 'Michael Fassbender, photo 2', 'Michael Fassbender, photo 3' ]);
    });

    test('names in Ukrainian', async () => {
        await renderAtUrl(<PhotoRow
            photos={ photos.slice(0, 2) }
            name="Майкл Фассбендер"
        />, '/uk/people/17288');

        expect(screen.getAllByRole('img')[ 1 ]).toHaveAccessibleName('Майкл Фассбендер, фото 2');
    });
});

describe('PhotoRing', () => {
    const group = () => screen.getByRole('group', { name: 'Photo gallery carousel' });
    const status = () => document.querySelector('[aria-live]');

    function click(name: string) {
        fireEvent.click(screen.getByRole('button', { name }));
    }

    // Фото навпроти глядача: його позиція дорівнює позиції кільця.
    function photoAt(position: number) {
        return document.querySelector(`[data-position="${ position }"] img`)?.getAttribute('src');
    }

    test('starts with the first photo, hidden from assistive technologies', async () => {
        await renderAtUrl(<PhotoRing photos={ photos } />, '/people/17288');

        expect(group()).toHaveTextContent('1 / 21');
        expect(screen.queryAllByRole('img')).toHaveLength(0);
        expect(document.querySelectorAll('[data-position]')).toHaveLength(11);
        expect(photoAt(0)).toContain(photos[ 0 ]!.path);
        expect(status()).toHaveAttribute('aria-live', 'off');
    });

    test('"Next photo" turns the ring by one and announces the photo', async () => {
        await renderAtUrl(<PhotoRing photos={ photos } />, '/people/17288');
        click('Next photo');

        expect(group()).toHaveTextContent('2 / 21');
        expect(document.querySelector('[data-ring]')?.getAttribute('style')).toContain('* 1)');
        expect(photoAt(1)).toContain(photos[ 1 ]!.path);
        expect(status()).toHaveAttribute('aria-live', 'polite');
        expect(status()).toHaveTextContent('Photo 2 of 21');
    });

    test('goes round: before the first photo is the last one, after it — the first', async () => {
        await renderAtUrl(<PhotoRing photos={ photos } />, '/people/17288');
        click('Previous photo');

        expect(group()).toHaveTextContent('21 / 21');
        expect(photoAt(-1)).toContain(photos[ 20 ]!.path);

        click('Next photo');

        expect(group()).toHaveTextContent('1 / 21');
    });
});

describe('PhotoGallery', () => {
    const row = () => document.querySelector('ul');
    const ring = () => document.querySelector('[data-photo-ring]');

    function renderGallery(count: number) {
        return renderAtUrl(<PhotoGallery
            photos={ photos.slice(0, count) }
            name={ NAME }
        />, '/people/17288');
    }

    test.each([ 0, 1 ])('%i photos — no section', async count => {
        const { container } = await renderGallery(count);

        expect(container).toBeEmptyDOMElement();
    });

    test('3 photos — only the row, on every width and without JS', async () => {
        await renderGallery(3);

        expect(screen.getByRole('region', { name: 'Photo gallery' })).toBeInTheDocument();
        expect(row()).not.toHaveClass('hidden');
        expect(row()).not.toHaveAttribute('data-photo-row');
        expect(ring()).toBeNull();
        expect(document.querySelector('noscript')).toBeNull();
    });

    test('6 photos — both: the row from lg, the ring below it', async () => {
        await renderGallery(6);

        expect(row()).toHaveClass('hidden', 'lg:grid');
        expect(row()).toHaveAttribute('data-photo-row');
        expect(ring()).toHaveClass('lg:hidden');
    });

    test('21 photos — only the ring', async () => {
        await renderGallery(21);

        expect(row()).toBeNull();
        expect(ring()).not.toHaveClass('lg:hidden');
        expect(screen.getByRole('group')).toHaveTextContent('1 / 21');
    });

    // Без JS: сітка всіх фото в `<noscript>`, стрілок немає.
    test('the server sends all photos in <noscript> and no arrows', async () => {
        const { router } = await renderGallery(21);
        const html = renderToString(<RouterProvider router={ router } />);
        const noscript = /<noscript>(.*?)<\/noscript>/s.exec(html)?.[ 1 ] ?? '';

        expect(noscript.match(/<li/g)).toHaveLength(21);
        expect(noscript).not.toContain('data-photo-row');
        expect(html).not.toContain('<button');
    });
});
