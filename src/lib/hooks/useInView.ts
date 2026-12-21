import { type RefObject, useEffect, useState } from 'react';

type Options = {
    // Яка частка елемента має бути на екрані. 0 — хоч піксель (за
    // замовчуванням): «повністю поза екраном» дає `false`.
    threshold?: number,
    // Звуження екрана, як у `IntersectionObserver`: `'-60px 0px 0px 0px'` —
    // смуга під липким хедером не рахується.
    rootMargin?: string,
    // Відповідь до першого звіту спостерігача (за замовчуванням `true`).
    // `false` — коли зайве «видно» дороге: сцена почала б вантажити код 3D
    // (r3f-foundation, D2).
    initial?: boolean
};

// Чи елемент на екрані (page-home, D4). Один `IntersectionObserver` замість
// обробника на кожен піксель скролу (O12).
//
// До першої відповіді спостерігача — `initial`, за замовчуванням `true`: hero
// стоїть угорі сторінки, і автопрокрутка не чекає на браузер; на сервері ефекту
// немає зовсім.
export function useInView(ref: RefObject<Element | null>, options: Options = {}) {
    const [ inView, setInView ] = useState(options.initial ?? true);
    const threshold = options.threshold ?? 0;
    const rootMargin = options.rootMargin;

    useEffect(() => {
        const element = ref.current;

        if (!element) {
            return;
        }

        const observer = new IntersectionObserver(entries => {
            const last = entries.at(-1);

            // `isIntersecting` правдивий за будь-якого перетину, тож поріг
            // перевіряється за часткою.
            if (last) {
                setInView(last.isIntersecting && last.intersectionRatio >= threshold);
            }
        }, { threshold, rootMargin });

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [ ref, threshold, rootMargin ]);

    return inView;
}
