import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';

import Modal from './Modal';

// spec ui-kit «Video previews and player» (каркас модалки); page-movie-tv-details, D6.

let dialogs: ReturnType<typeof stubDialog>;

beforeEach(() => {
    dialogs = stubDialog();
});

afterEach(() => {
    unstubDialog();
});

function modal(open: boolean, onClose: () => void, size?: 'fit' | 'tall' | 'photo' | 'search') {
    return (
        <Modal
            open={ open }
            size={ size }
            labelledBy="video-title"
            controls={ <span>1 / 3</span> }
            onClose={ onClose }
        >
            <h2 id="video-title">Fight Club trailer</h2>
            <p>Player</p>
        </Modal>
    );
}

function renderModal(open: boolean, onClose = vi.fn(), size?: 'fit' | 'tall' | 'photo' | 'search') {
    const view = render(modal(open, onClose, size));

    return { ...view, onClose };
}

describe('Modal', () => {
    test('open — a modal dialog named by its heading, controls left of "Close"', () => {
        renderModal(true);

        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });

        expect(dialogs.showModal).toHaveBeenCalledTimes(1);
        expect(dialog).toHaveAttribute('open');
        expect(screen.getByText('1 / 3').compareDocumentPosition(screen.getByRole('button', { name: 'Close' })))
            .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    test('closed — no showModal', () => {
        renderModal(false);

        expect(dialogs.showModal).not.toHaveBeenCalled();
    });

    test('"Close" closes it and reports to the owner', () => {
        const { onClose } = renderModal(true);

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(dialogs.close).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('a click on the backdrop (the dialog itself) closes it, a click inside does not', () => {
        const { onClose } = renderModal(true);
        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });

        fireEvent.click(screen.getByText('Player'));
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.click(dialog);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Esc закриває діалог браузер, і приходить та сама подія `close`.
    test('any native close reaches onClose', () => {
        const { onClose } = renderModal(true);

        (screen.getByRole('dialog', { name: 'Fight Club trailer' }) as HTMLDialogElement).close();

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('open → false closes the dialog', () => {
        const { rerender, onClose } = renderModal(true);

        rerender(
            <Modal
                open={ false }
                labelledBy="video-title"
                onClose={ onClose }
            >
                <h2 id="video-title">Fight Club trailer</h2>
            </Modal>
        );

        expect(dialogs.close).toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('a centred window from md, a bottom sheet with a handle on mobile', () => {
        renderModal(true);

        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });

        expect(dialog).toHaveClass('max-w-200', 'max-md:mb-0', 'max-md:w-full', 'max-md:rounded-b-none');
    });

    // page-season-episode-modal, D3: висока модалка епізоду.
    test('tall — fixed header, the body scrolls on its own', () => {
        renderModal(true, vi.fn(), 'tall');

        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });
        const body = screen.getByText('Player').parentElement!;

        expect(dialog).toHaveClass('h-[calc(100dvh-80px)]', 'max-md:h-[calc(100dvh-120px)]');
        expect(body).toHaveClass('overflow-y-auto', 'overscroll-contain', 'flex-1');
    });

    test('fit — no fixed height and no scrolling body', () => {
        renderModal(true);

        expect(screen.getByRole('dialog', { name: 'Fight Club trailer' })).not.toHaveClass('h-[calc(100dvh-80px)]');
        expect(screen.getByText('Player').parentElement).not.toHaveClass('overflow-y-auto');
    });

    // gallery-viewer-and-crew, D2: фото 421 і падінги по 20.
    test('photo — as "fit", but 461 wide; still a full-width sheet on mobile', () => {
        renderModal(true, vi.fn(), 'photo');

        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });

        expect(dialog).toHaveClass('max-w-115.25', 'max-md:max-w-full');
        expect(dialog).not.toHaveClass('max-w-200');
        expect(dialog).not.toHaveClass('h-[calc(100dvh-80px)]');
    });

    // Зміна search, D9: вікно 680 вгорі, на mobile — весь екран; прокрутку вмісту
    // дає власник, щоб поле й таби лишалися на місці.
    test('search — a 680 window at the top, full screen without a handle on mobile', () => {
        renderModal(true, vi.fn(), 'search');

        const dialog = screen.getByRole('dialog', { name: 'Fight Club trailer' });
        const body = screen.getByText('Player').parentElement!;

        expect(dialog).toHaveClass('max-w-170', 'md:mt-24', 'max-md:h-dvh', 'max-md:rounded-none');
        expect(dialog).not.toHaveClass('max-md:rounded-b-none');
        expect(dialog.querySelector('[aria-hidden="true"].rounded-full')).toBeNull();
        expect(body).toHaveClass('min-h-0', 'flex-auto');
        expect(body).not.toHaveClass('overflow-y-auto');
    });

    // Сервер віддає відкриту модалку видимою: атрибут `open` без `showModal()`.
    test('server render of an open modal carries the open attribute', () => {
        const html = renderToString(modal(true, vi.fn()));

        expect(html).toMatch(/<dialog[^>]* open=""/);
        expect(renderToString(modal(false, vi.fn()))).not.toMatch(/<dialog[^>]* open/);
    });

    // Без JS «Close» закриває діалог формою `method="dialog"`; з JS — той самий шлях.
    test('"Close" is the submit button of a method="dialog" form; submitting it reports to the owner', () => {
        const { onClose } = renderModal(true);
        const button = screen.getByRole('button', { name: 'Close' });
        const form = button.closest('form');

        expect(button).toHaveAttribute('type', 'submit');
        expect(form).toHaveAttribute('method', 'dialog');

        fireEvent.submit(form!);

        expect(dialogs.close).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Back закриває модалку пропом — `onClose` дав би ще одну навігацію.
    test('closing by the prop does not call onClose; a later user close does', () => {
        const onClose = vi.fn();
        const { rerender } = render(modal(true, onClose));

        rerender(modal(false, onClose));

        expect(dialogs.close).toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();

        rerender(modal(true, onClose));
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('busy marks the body for assistive technology', () => {
        render(
            <Modal
                labelledBy="t"
                open
                busy
                onClose={ vi.fn() }
            >
                <h2 id="t">Pilot</h2>
            </Modal>
        );

        expect(screen.getByText('Pilot').parentElement).toHaveAttribute('aria-busy', 'true');
    });
});
