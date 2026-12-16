import { fireEvent, render, screen } from '@testing-library/react';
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

function renderModal(open: boolean, onClose = vi.fn()) {
    const view = render(
        <Modal
            open={ open }
            labelledBy="video-title"
            controls={ <span>1 / 3</span> }
            onClose={ onClose }
        >
            <h2 id="video-title">Fight Club trailer</h2>
            <p>Player</p>
        </Modal>
    );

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
});
