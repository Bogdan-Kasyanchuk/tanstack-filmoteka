import { type RefObject, useLayoutEffect } from 'react';

// Змінна, яку читає утиліта `fit-lines` (`app.css`): `-webkit-line-clamp`.
export const FIT_LINES_VAR = '--fit-lines';

// «…» в кінці тексту, обрізаного утилітою `fit-lines` (опис hero; рішення
// користувача 2026-12-15). CSS сам обрізає текст по цілих рядках у висоту,
// що лишилась, але три крапки ставить лише `line-clamp` з числом рядків, а
// воно залежить від висоти назви. Хук міряє: скільки рядків видно
// (`clientHeight`) і скільки їх усього (`scrollHeight`); якщо видно не все —
// пише число в `--fit-lines`, інакше прибирає змінну.
//
// Спостерігає батька, а не сам текст: висоту, що лишилась, задає він, а
// власний розмір тексту хук міняє сам. Перед виміром змінна знімається —
// інакше обрізаний текст «вмістився б» і не виріс би назад на ширшому екрані.
// Без JS лишається обрізка по рядку без «…».
export function useFitLines(ref: RefObject<HTMLElement | null>, content: string) {
    useLayoutEffect(() => {
        const element = ref.current;
        const parent = element?.parentElement;

        if (!element || !parent) {
            return;
        }

        const fit = () => {
            element.style.removeProperty(FIT_LINES_VAR);

            const lineHeight = parseFloat(getComputedStyle(element).lineHeight);

            if (!(lineHeight > 0)) {
                return;
            }

            const visible = Math.round(element.clientHeight / lineHeight);
            const total = Math.round(element.scrollHeight / lineHeight);

            if (visible > 0 && visible < total) {
                element.style.setProperty(FIT_LINES_VAR, String(visible));
            }
        };

        fit();

        const observer = new ResizeObserver(fit);

        observer.observe(parent);

        return () => {
            observer.disconnect();
        };
    }, [ ref, content ]);
}
