import { useEffect, useEffectEvent, useState } from 'react';

import { isTooShort } from './searchQuery';

// Пауза набору, після якої текст стає запитом, — і на сторінці, і в попапі.
export const SEARCH_PAUSE = 300;

type Options = {
    // Запит з адреси: єдине джерело стану сторінки.
    query: string,
    // Навігація на новий запит (порожній — прибрати).
    commit: (query: string) => void
};

// Текст поля сторінки пошуку (D4; баги 2.1, 2.2, 2.6). Поле водночас керує
// адресою і слухає її, тож просто копіювати запит у стан не можна: відповідь на
// «the» приходить, коли в полі вже «the wi», і стерла б набране.
//
// - `sent` — власні запити, що ще не стали адресою. Якщо адреса змінилася на
//   один із них — це наша навігація, текст не чіпаємо; інакше — чужа (Back,
//   посилання, попап), і поле показує її запит.
// - Останній відправлений запит дочекався — решту `sent` роутер скасував, тож
//   забуваємо її: пізніша чужа навігація на той самий запит уже не наша.
// - Звірка — під час рендеру, а не в ефекті: без кадру зі старим текстом.
//   `seen` і `sent` — стан, а не ref: React Compiler не дозволяє читати ref у
//   рендері.
export function useSearchTerm({ query, commit }: Options) {
    const [ term, setTerm ] = useState(query);
    const [ seen, setSeen ] = useState(query);
    const [ sent, setSent ] = useState<string[]>([]);
    const settled = sent.length > 0 && sent.at(-1) === query;

    if (query !== seen || settled) {
        const own = sent.indexOf(query);

        setSeen(query);
        setSent(settled || own === -1 ? [] : sent.slice(own + 1));

        if (own === -1) {
            setTerm(query);
        }
    }

    // Запит, який адреса вже має чи от-от матиме.
    const known = sent.at(-1) ?? seen;

    const send = (text: string) => {
        const next = text.trim();

        if (isTooShort(next) || next === known) {
            return;
        }

        setSent([ ...sent, next ]);
        commit(next);
    };

    const onPause = useEffectEvent(() => {
        send(term);
    });

    // Залежність від `known` скасовує паузу, коли запит уже відправлено (Enter,
    // blur) або адресу змінив хтось інший.
    useEffect(() => {
        const timer = setTimeout(onPause, SEARCH_PAUSE);

        return () => {
            clearTimeout(timer);
        };
    }, [ term, known ]);

    return {
        term,
        setTerm,
        // Enter і blur: не чекати паузи.
        flush: () => {
            send(term);
        },
        clear: () => {
            setTerm('');
            send('');
        }
    };
}
