import { type RefObject, useEffect, useState } from 'react';

// Чи є хоч піксель елемента на екрані (page-home, D4): `threshold: 0` —
// «повністю поза екраном» дає `false`. Один `IntersectionObserver` замість
// обробника на кожен піксель скролу (O12).
//
// До першої відповіді спостерігача — `true`: hero стоїть угорі сторінки, і
// автопрокрутка не чекає на браузер; на сервері ефекту немає зовсім.
export function useInView(ref: RefObject<Element | null>) {
    const [ inView, setInView ] = useState(true);

    useEffect(() => {
        const element = ref.current;

        if (!element) {
            return;
        }

        const observer = new IntersectionObserver(entries => {
            const last = entries.at(-1);

            if (last) {
                setInView(last.isIntersecting);
            }
        }, { threshold: 0 });

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [ ref ]);

    return inView;
}
