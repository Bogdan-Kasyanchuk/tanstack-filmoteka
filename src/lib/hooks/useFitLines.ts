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
//
// Висоту тексту хук не змінює. Без JS обгортка стискається до місця, що
// лишилось, а залишок (менше рядка) лежить під текстом. `line-clamp`
// зменшив би власну висоту тексту до N рядків, обгортка стиснулася б слідом,
// і залишок перейшов би нагору hero: після гідратації вміст зсунувся б.
// Тож разом з числом рядків обгортка дістає `min-height` — свою висоту до
// обрізки, ту саму, що дав CSS. Саме обгортка, а не текст: `line-clamp`
// ховає решту тексту лише краєм блоку, і вищий за N рядків текст показав
// би верх наступного рядка.
//
// Переміряє й після завантаження шрифтів: із запасним шрифтом назва іншої
// висоти, а обгортка, що тримає `min-height`, сама розміру не змінить.
export function useFitLines(ref: RefObject<HTMLElement | null>, content: string) {
    useLayoutEffect(() => {
        const element = ref.current;
        const parent = element?.parentElement;

        if (!element || !parent) {
            return;
        }

        const fit = () => {
            element.style.removeProperty(FIT_LINES_VAR);
            parent.style.removeProperty('min-height');

            const lineHeight = parseFloat(getComputedStyle(element).lineHeight);

            if (!(lineHeight > 0)) {
                return;
            }

            const visible = Math.round(element.clientHeight / lineHeight);
            const total = Math.round(element.scrollHeight / lineHeight);

            if (visible > 0 && visible < total) {
                parent.style.setProperty('min-height', `${ parent.clientHeight }px`);
                element.style.setProperty(FIT_LINES_VAR, String(visible));
            }
        };

        fit();

        const observer = new ResizeObserver(fit);
        // jsdom і старі браузери не мають Font Loading API.
        const fonts = 'fonts' in document ? document.fonts : null;

        observer.observe(parent);
        fonts?.addEventListener('loadingdone', fit);

        return () => {
            observer.disconnect();
            fonts?.removeEventListener('loadingdone', fit);
        };
    }, [ ref, content ]);
}
