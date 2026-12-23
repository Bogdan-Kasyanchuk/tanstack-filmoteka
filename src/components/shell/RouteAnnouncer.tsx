import { useRouter } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { pageChangeResponse } from './pageChange';
import { focusTop } from './topAnchor';

// Перехід між сторінками для допоміжних технологій (polish-a11y-perf, D4; spec
// app-shell «Page change is announced»): без перезавантаження браузер нічого не
// оголошує, а фокус лишається на елементі, якого вже немає.
//
// - Область порожня з першого рендеру: регіон, що з'явився разом із текстом,
//   зазвичай не оголошують.
// - `onRendered` — нова сторінка вже в DOM разом із `<title>` і відкритою
//   модалкою. Що робити — таблиця в `pageChangeResponse`.
// - На початку переходу область порожніє: той самий заголовок двічі поспіль
//   інакше не змінив би DOM, і його б не оголосили.
export default function RouteAnnouncer() {
    const router = useRouter();
    const [ message, setMessage ] = useState('');
    const title = useRef('');

    useEffect(() => {
        title.current = document.title;

        const unsubscribers = [
            router.subscribe('onBeforeNavigate', () => {
                setMessage('');
            }),
            router.subscribe('onRendered', event => {
                const response = pageChangeResponse({
                    from: event.fromLocation?.pathname,
                    to: event.toLocation.pathname,
                    titleChanged: document.title !== title.current,
                    dialogOpen: document.querySelector('dialog[open]') !== null,
                    announcesItself: document.querySelector('main [role="status"]') !== null
                });

                title.current = document.title;

                if (response.focusTop) {
                    focusTop();
                }

                if (response.announce) {
                    setMessage(document.title);
                }
            })
        ];

        return () => {
            for (const unsubscribe of unsubscribers) {
                unsubscribe();
            }
        };
    }, [ router ]);

    return (
        <p
            aria-live="polite"
            aria-atomic="true"
            data-testid="route-announcer"
            className="sr-only"
        >
            { message }
        </p>
    );
}
