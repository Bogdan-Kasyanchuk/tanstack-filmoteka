import { useHydrated } from '@tanstack/react-router';
import { type ReactNode, useLayoutEffect, useRef } from 'react';

import { Close } from '@/components/icons';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import IconButton from './IconButton';

type Props = {
    open: boolean,
    // Модалку закрив користувач: Esc, «Close» чи клік поза вікном. Стан
    // відкриття — у власника, `Modal` лише повідомляє. Закриття пропом
    // (`open` → `false`) сюди не приходить.
    onClose: () => void,
    // id заголовка всередині — доступне ім'я модалки
    labelledBy: string,
    // `fit` — висота за вмістом (відео); `tall` — майже на весь екран, шапка
    // нерухома, тіло прокручується (епізод); `photo` — як `fit`, але вузька:
    // портретному фото у вікні на 800 лишалося б по 190 порожнечі з боків;
    // `search` — вікно 680 вгорі, на mobile — весь екран, без ручки й лінії;
    // прокручує вміст власник, щоб таби під полем лишалися на місці.
    size?: 'fit' | 'tall' | 'photo' | 'search',
    // Керування зліва в шапці (стрілки й лічильник відео, фото, епізоду)
    controls?: ReactNode,
    // `aria-busy` тіла: вміст оновлюється (крок до іншого епізоду)
    busy?: boolean,
    children: ReactNode
};

const WIDTHS = {
    fit: 'max-w-200',
    tall: 'max-w-200',
    photo: 'max-w-115.25',
    search: 'max-w-170'
} as const;

// Модалка (spec ui-kit «Video previews and player»; page-movie-tv-details, D6;
// page-season-episode-modal, D3; каркас — дошки модалки епізоду,
// `VideoModal` / `MobileVideoModal`).
//
// - Нативний `<dialog>` з `showModal()`: фокус-пастку, Esc, `::backdrop`,
//   top layer і повернення фокуса на елемент, що відкрив модалку, дає браузер.
//   Прокрутку сторінки під нею зупиняє `html:has(dialog[open])` в app.css.
// - До гідратації відкрита модалка приходить з сервера з атрибутом `open`:
//   видима, але ще не модальна (вигляд — `dialog[open]:not(:modal)` в app.css).
//   Після гідратації React знімає атрибут (події `close` це не дає), а ефект
//   кличе `showModal()`. Layout-ефект — щоб між ними не було кадру без модалки.
// - «Close» — кнопка `<form method="dialog">`: без JS браузер закриває діалог
//   сам. З JS сабміт перехоплюється й іде тим самим `close()`.
// - Будь-яке закриття користувачем (Esc теж) приходить подією `close` →
//   `onClose`. Закриття пропом позначене заздалегідь і `onClose` не кличе:
//   інакше Back, що закрив модалку, через `onClose` дав би ще одну навігацію.
// - Клік поза вікном: подія з `target === dialog` — це `::backdrop`, бо
//   вміст займає весь діалог без падінгів. `closedby="any"` Safari не знає.
// - Desktop — вікно 800 (`photo` — 461: фото 421 і падінги) по центру з лінією під шапкою; mobile — панель,
//   прибита донизу, з ручкою, без лінії, тіло `0 20 20`. `tall` — на 40 від
//   країв вікна на desktop і від 120 згори на mobile; внизу тіла — затухання 80.
// - `busy` — `aria-busy` і приглушене тіло: вміст ще старий, новий вантажиться.
export default function Modal(props: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const closingByProp = useRef(false);
    const hydrated = useHydrated();
    const tall = props.size === 'tall';
    const search = props.size === 'search';

    useLayoutEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || !hydrated) {
            return;
        }

        if (props.open && !dialog.open) {
            dialog.showModal();
        }

        if (!props.open && dialog.open) {
            closingByProp.current = true;
            dialog.close();
        }
    }, [ props.open, hydrated ]);

    const close = () => {
        dialogRef.current?.close();
    };

    return (
        <dialog
            ref={ dialogRef }
            open={ !hydrated && props.open ? true : undefined }
            aria-labelledby={ props.labelledBy }
            className={
                cn([
                    'm-auto w-[calc(100%-40px)] overflow-hidden rounded-16 bg-surface p-0 text-text shadow-modal backdrop:bg-bg/72 backdrop:backdrop-blur-xl',
                    WIDTHS[ props.size ?? 'fit' ],
                    { 'h-[calc(100dvh-80px)] max-h-none max-md:h-[calc(100dvh-120px)]': tall },
                    'max-md:mb-0 max-md:w-full max-md:max-w-full max-md:rounded-b-none max-md:shadow-sheet',
                    { 'open:flex max-md:m-0 max-md:h-dvh max-md:max-h-none max-md:rounded-none max-md:bg-bg max-md:shadow-none md:mt-24 md:max-h-[calc(100dvh-136px)]': search }
                ])
            }
            onClose={ () => {
                if (closingByProp.current) {
                    closingByProp.current = false;

                    return;
                }

                props.onClose();
            } }
            onClick={ event => {
                if (event.target === event.currentTarget) {
                    close();
                }
            } }
        >
            <div
                className={
                    cn([
                        'relative flex flex-col',
                        { 'h-full': tall, 'min-h-0 w-full': search }
                    ])
                }
            >
                { search ? null : (
                    <span
                        aria-hidden="true"
                        className={
                            cn([
                                'absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/40',
                                'md:hidden'
                            ])
                        }
                    />
                ) }
                <div
                    className={
                        cn([
                            'flex shrink-0 items-center gap-2 p-5',
                            search ? 'gap-4 pb-0' : 'md:border-b md:border-white/6'
                        ])
                    }
                >
                    { props.controls }
                    <form
                        method="dialog"
                        className="ml-auto"
                        onSubmit={ event => {
                            event.preventDefault();
                            close();
                        } }
                    >
                        <IconButton
                            type="submit"
                            label={ m.a11y_close() }
                            shape="round"
                        >
                            <Close />
                        </IconButton>
                    </form>
                </div>
                <div
                    aria-busy={ props.busy || undefined }
                    className={
                        cn([
                            'flex flex-col gap-5 px-5 pb-5 transition-opacity aria-busy:opacity-60',
                            { 'min-h-0 flex-1 overflow-y-auto overscroll-contain pb-0 after:pointer-events-none after:sticky after:bottom-0 after:-mt-5 after:h-20 after:shrink-0 after:soft-shade after:[--shade-color:var(--color-surface)]': tall },
                            search ? 'min-h-0 flex-auto pt-5 pb-0' : 'md:pt-5'
                        ])
                    }
                >
                    { props.children }
                </div>
            </div>
        </dialog>
    );
}
