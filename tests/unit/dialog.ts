import { vi } from 'vitest';

// jsdom не має `HTMLDialogElement.showModal` / `close` (page-movie-tv-details,
// D16). Стаб відтворює те, що з них потрібно компонентам: атрибут `open` і
// подію `close` після закриття. Фокус-пастку, Esc, top layer і повернення
// фокуса дає браузер — їх перевіряє Playwright.
//
//   const dialogs = stubDialog();
//   dialogs.showModal.mock.calls …
export function stubDialog() {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
    });
    const close = vi.fn(function (this: HTMLDialogElement) {
        if (!this.hasAttribute('open')) {
            return;
        }

        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
    });

    for (const [ name, value ] of Object.entries({ showModal, close })) {
        Object.defineProperty(HTMLDialogElement.prototype, name, { configurable: true, writable: true, value });
    }

    Object.defineProperty(HTMLDialogElement.prototype, 'open', {
        configurable: true,
        get(this: HTMLDialogElement) {
            return this.hasAttribute('open');
        }
    });

    return { showModal, close };
}

export function unstubDialog() {
    for (const name of [ 'showModal', 'close', 'open' ]) {
        delete (HTMLDialogElement.prototype as unknown as Record<string, unknown>)[ name ];
    }
}
