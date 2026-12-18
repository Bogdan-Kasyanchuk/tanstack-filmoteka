import { RouterProvider } from '@tanstack/react-router';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { useHeroCarousel } from '@/components/home/useHeroCarousel';
import { loadPerson } from '@/tmdb/person.server';
import type { Photo } from '@/tmdb/schemas/details';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { renderAtUrl } from '../../../tests/unit/router';

import GalleryPhoto from './GalleryPhoto';
import PhotoGallery from './PhotoGallery';
import PhotoRing from './PhotoRing';
import PhotoRow from './PhotoRow';

// spec «Photo gallery», «Photo ring controls», «Photo viewer»; page-person, D5,
// D6; gallery-viewer-and-crew, D1, D4. На якій
// ширині що видно — e2e: розкладки й медіа-запитів jsdom не рахує.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const NAME = 'Michael Fassbender';

let photos: Photo[];

beforeAll(async () => {
    ({ photos } = await loadPerson({ id: 17288, locale: 'en' }));
});

beforeEach(() => {
    stubDialog();
});

afterEach(() => {
    unstubDialog();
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

    test('opens by a button named like the photo, so the image itself is silent', async () => {
        const onOpen = vi.fn();

        await renderAtUrl(<GalleryPhoto
            photo={ rated() }
            alt="Michael Fassbender, photo 2"
            sizes="100px"
            onOpen={ onOpen }
        />, '/people/17288');

        const button = screen.getByRole('button', { name: 'Michael Fassbender, photo 2' });

        expect(button).toHaveAttribute('aria-haspopup', 'dialog');
        expect(screen.queryByRole('img')).toBeNull();

        fireEvent.click(button);

        // WebKit на macOS не фокусує кнопку кліком, а `<dialog>` повертає фокус туди, де він був.
        expect(button).toHaveFocus();
        expect(onOpen).toHaveBeenCalledTimes(1);
    });

    test('the server sends the image with its name and no button', async () => {
        const { router } = await renderAtUrl(<GalleryPhoto
            photo={ rated() }
            alt="Michael Fassbender, photo 2"
            sizes="100px"
            onOpen={ vi.fn() }
        />, '/people/17288');
        const html = renderToString(<RouterProvider router={ router } />);

        expect(html).toContain('alt="Michael Fassbender, photo 2"');
        expect(html).not.toContain('<button');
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

    test('tells which photo to open', async () => {
        const onOpen = vi.fn();

        await renderAtUrl(<PhotoRow
            photos={ photos.slice(0, 3) }
            name={ NAME }
            onOpen={ onOpen }
        />, '/people/17288');

        fireEvent.click(screen.getByRole('button', { name: 'Michael Fassbender, photo 2' }));

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(1);
    });
});

// Кільце зі своєю каруселлю, як у `PhotoGallery`.
function Ring(props: { onOpen?: (position: number) => void }) {
    const carousel = useHeroCarousel({ total: photos.length, canAutoplay: false });

    return (
        <PhotoRing
            photos={ photos }
            name={ NAME }
            carousel={ carousel }
            onOpen={ props.onOpen ?? vi.fn() }
        />
    );
}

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

    test('starts with the first photo; the turning photos are hidden from assistive technologies', async () => {
        await renderAtUrl(<Ring />, '/people/17288');

        expect(group()).toHaveTextContent('1 / 21');
        expect(screen.queryAllByRole('img')).toHaveLength(0);
        expect(document.querySelectorAll('[data-position]')).toHaveLength(11);
        expect(photoAt(0)).toContain(photos[ 0 ]!.path);
        expect(status()).toHaveAttribute('aria-live', 'off');
    });

    test('"Next photo" turns the ring by one and announces the photo', async () => {
        await renderAtUrl(<Ring />, '/people/17288');
        click('Next photo');

        expect(group()).toHaveTextContent('2 / 21');
        expect(document.querySelector('[data-ring]')?.getAttribute('style')).toContain('* 1)');
        expect(photoAt(1)).toContain(photos[ 1 ]!.path);
        expect(status()).toHaveAttribute('aria-live', 'polite');
        expect(status()).toHaveTextContent('Photo 2 of 21');
    });

    test('goes round: before the first photo is the last one, after it — the first', async () => {
        await renderAtUrl(<Ring />, '/people/17288');
        click('Previous photo');

        expect(group()).toHaveTextContent('21 / 21');
        expect(photoAt(-1)).toContain(photos[ 20 ]!.path);

        click('Next photo');

        expect(group()).toHaveTextContent('1 / 21');
    });

    const photoButtons = () => screen.getAllByRole('button', { name: /, photo \d+$/ });

    test('one photo button — the photo in the centre; a step renames the same button', async () => {
        const onOpen = vi.fn();

        await renderAtUrl(<Ring onOpen={ onOpen } />, '/people/17288');

        const button = screen.getByRole('button', { name: 'Michael Fassbender, photo 1' });

        expect(photoButtons()).toEqual([ button ]);
        expect(button).toHaveAttribute('aria-haspopup', 'dialog');

        click('Next photo');

        expect(photoButtons()).toEqual([ button ]);
        expect(button).toHaveAccessibleName('Michael Fassbender, photo 2');

        fireEvent.click(button);
        expect(onOpen).toHaveBeenCalledExactlyOnceWith(1);
    });

    test('a click on a side photo opens that photo', async () => {
        const onOpen = vi.fn();

        await renderAtUrl(<Ring onOpen={ onOpen } />, '/people/17288');
        fireEvent.click(document.querySelector('[data-position="2"] img')!);

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(2);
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

    const dialog = (number: number) => screen.getByRole('dialog', { name: `${ NAME }, photo ${ number }` });

    function press(name: string) {
        fireEvent.click(screen.getByRole('button', { name }));
    }

    // Стрілки модалки: у кільця під нею — такі самі імена.
    function step(number: number, name: string) {
        fireEvent.click(within(dialog(number)).getByRole('button', { name }));
    }

    test('the ring follows the viewer and takes the focus after it', async () => {
        await renderGallery(21);
        press(`${ NAME }, photo 1`);
        step(1, 'Next photo');
        step(2, 'Next photo');

        expect(dialog(3)).toHaveTextContent('3 / 21');

        step(3, 'Close');

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('group')).toHaveTextContent('3 / 21');
        expect(screen.getByRole('button', { name: `${ NAME }, photo 3` })).toHaveFocus();
    });

    test('a side photo of the ring opens itself', async () => {
        await renderGallery(21);
        fireEvent.click(document.querySelector('[data-position="-1"] img')!);

        expect(dialog(21)).toHaveTextContent('21 / 21');
    });

    // Розкладки в jsdom немає: ширина фото підставна.
    test('a drag by a photo turns the ring and does not open the viewer', async () => {
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(160);
        Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: vi.fn() });

        await renderGallery(21);

        const photo = document.querySelector('[data-position="0"] img')!;
        const turning = document.querySelector('[data-ring]')!;
        const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };

        fireEvent.pointerDown(photo, { ...pointer, clientX: 300 });
        fireEvent.pointerMove(photo, { ...pointer, clientX: 260 });

        expect(turning.getAttribute('style')).toContain('* 0.25)');
        expect(turning).toHaveClass('transition-none');

        fireEvent.pointerMove(photo, { ...pointer, clientX: 140 });
        fireEvent.pointerUp(photo, { ...pointer, buttons: 0, clientX: 140 });
        fireEvent.click(photo, { detail: 1 });

        expect(screen.getByRole('group')).toHaveTextContent('2 / 21');
        expect(turning).not.toHaveClass('transition-none');
        expect(screen.queryByRole('dialog')).toBeNull();

        press('Next photo');
        expect(screen.getByRole('group')).toHaveTextContent('3 / 21');

        vi.restoreAllMocks();
        delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture;
    });

    test('from the row the focus comes back to the photo that opened the viewer', async () => {
        await renderGallery(6);

        const second = within(row()!).getByRole('button', { name: `${ NAME }, photo 2` });

        fireEvent.click(second);
        step(2, 'Next photo');
        step(3, 'Close');

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(second).toHaveFocus();
    });

    test('the row opens the right photo after the viewer was elsewhere', async () => {
        await renderGallery(3);
        press(`${ NAME }, photo 3`);
        step(3, 'Close');
        press(`${ NAME }, photo 2`);

        expect(dialog(2)).toHaveTextContent('2 / 3');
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
