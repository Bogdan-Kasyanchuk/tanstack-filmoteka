import { type ReactNode, useEffect, useRef } from 'react';

import { Close } from '@/components/icons';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import IconButton from './IconButton';

type Props = {
    open: boolean,
    // Модалку закрили: Esc, «Close» чи клік поза вікном. Стан відкриття —
    // у власника, `Modal` лише повідомляє.
    onClose: () => void,
    // id заголовка всередині — доступне ім'я модалки
    labelledBy: string,
    // Керування зліва в шапці (стрілки й лічильник відео, епізоду)
    controls?: ReactNode,
    children: ReactNode
};

// Модалка (spec ui-kit «Video previews and player»; page-movie-tv-details, D6;
// каркас — дошки модалки епізоду, `VideoModal` / `MobileVideoModal`).
//
// - Нативний `<dialog>` з `showModal()`: фокус-пастку, Esc, `::backdrop`,
//   top layer і повернення фокуса на елемент, що відкрив модалку, дає браузер.
//   Прокрутку сторінки під нею зупиняє `html:has(dialog[open])` в app.css.
// - Проп `open` керує `showModal()` / `close()`; будь-яке закриття (Esc теж)
//   приходить подією `close` → `onClose`, і власник скидає свій стан.
// - Клік поза вікном: подія з `target === dialog` — це `::backdrop`, бо
//   вміст займає весь діалог без падінгів. `closedby="any"` Safari не знає.
// - Desktop — вікно 800 по центру з лінією під шапкою; mobile — панель,
//   прибита донизу, з ручкою, без лінії, тіло `0 20 20`.
export default function Modal(props: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (props.open && !dialog.open) {
            dialog.showModal();
        }

        if (!props.open && dialog.open) {
            dialog.close();
        }
    }, [ props.open ]);

    const close = () => {
        dialogRef.current?.close();
    };

    return (
        <dialog
            ref={ dialogRef }
            aria-labelledby={ props.labelledBy }
            className={
                cn([
                    'm-auto w-[calc(100%-40px)] max-w-200 overflow-hidden rounded-16 bg-surface p-0 text-text shadow-modal backdrop:bg-bg/72 backdrop:backdrop-blur-xl',
                    'max-md:mb-0 max-md:w-full max-md:max-w-full max-md:rounded-b-none max-md:shadow-sheet'
                ])
            }
            onClose={ () => {
                props.onClose();
            } }
            onClick={ event => {
                if (event.target === event.currentTarget) {
                    close();
                }
            } }
        >
            <div className="relative flex flex-col">
                <span
                    aria-hidden="true"
                    className={
                        cn([
                            'absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/40',
                            'md:hidden'
                        ])
                    }
                />
                <div
                    className={
                        cn([
                            'flex items-center gap-2 p-5',
                            'md:border-b md:border-white/6'
                        ])
                    }
                >
                    { props.controls }
                    <IconButton
                        label={ m.a11y_close() }
                        shape="round"
                        className="ml-auto"
                        onClick={ close }
                    >
                        <Close />
                    </IconButton>
                </div>
                <div
                    className={
                        cn([
                            'flex flex-col gap-5 px-5 pb-5',
                            'md:pt-5'
                        ])
                    }
                >
                    { props.children }
                </div>
            </div>
        </dialog>
    );
}
