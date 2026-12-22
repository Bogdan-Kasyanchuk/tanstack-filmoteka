import { useHydrated } from '@tanstack/react-router';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

// Класи обрізання — повними рядками: Tailwind бачить лише ті, що є в коді.
const LINES = {
    4: 'line-clamp-4',
    5: 'line-clamp-5',
    6: 'line-clamp-6'
} as const;

const MD_LINES = {
    9: 'md:line-clamp-9'
} as const;

type Props = {
    // Рядок або рядковий вміст (виділення у відгуку): тег навколо — `<p>`.
    children: ReactNode,
    // Скільки рядків видно в згорнутому стані; `mdLines` — від 768 px.
    lines: keyof typeof LINES,
    mdLines?: keyof typeof MD_LINES,
    // Шрифт і колір тексту — справа місця, де він стоїть.
    className?: string
};

// Довгий текст з «Read more» (spec ui-kit «Expandable text»; page-movie-tv-details,
// D8; O12 — без react-truncate).
//
// - Обрізання — CSS `line-clamp` з «…» від браузера.
// - Чи обрізано — `scrollHeight > clientHeight`, перевірка в `ResizeObserver`:
//   ширина й шрифт змінюють відповідь. Розгорнутий текст не міряється — він
//   завжди «вміщується», і кнопка лишається «Read less».
// - Кнопка — лише після гідратації й лише для обрізаного тексту. Під текстом,
//   а не «… Read more» в кінці рядка (Відхилення 3).
// - Без JS `<noscript>`-стиль кореня знімає обрізання з `[data-expandable]`
//   (`__root.tsx`): текст повний, кнопки немає.
// - Розгортання не переміщує фокус: кнопка та сама, змінюється лише текст.
export default function ExpandableText(props: Props) {
    const id = useId();
    const textRef = useRef<HTMLParagraphElement>(null);
    const hydrated = useHydrated();
    const [ expanded, setExpanded ] = useState(false);
    const [ clamped, setClamped ] = useState(false);

    useEffect(() => {
        const text = textRef.current;

        if (!text || expanded) {
            return;
        }

        const measure = () => {
            setClamped(text.scrollHeight > text.clientHeight);
        };

        measure();

        const observer = new ResizeObserver(measure);

        observer.observe(text);

        return () => {
            observer.disconnect();
        };
    }, [ expanded, props.children ]);

    const clamp = expanded ? null : [ LINES[ props.lines ], props.mdLines ? MD_LINES[ props.mdLines ] : null ];

    return (
        <div className="flex flex-col items-start gap-3">
            <p
                ref={ textRef }
                id={ id }
                data-expandable=""
                className={ cn('whitespace-pre-line', clamp, props.className) }
            >
                { props.children }
            </p>
            { hydrated && (clamped || expanded) ? (
                <button
                    type="button"
                    aria-expanded={ expanded }
                    aria-controls={ id }
                    className="text-14 font-bold text-lamp hover:underline hover:underline-offset-4"
                    onClick={ () => {
                        setExpanded(value => !value);
                    } }
                >
                    { expanded ? m.action_read_less() : m.action_read_more() }
                </button>
            ) : null }
        </div>
    );
}
