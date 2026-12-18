import { useEffect, useState } from 'react';

// Значення, що «влаштувалося»: останнє, яке не змінювалося `delay` мс (зміна
// search, D10). Проміжні не проходять; розмонтування скасовує таймер.
export function useDebouncedValue<TValue>(value: TValue, delay: number) {
    const [ settled, setSettled ] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setSettled(value);
        }, delay);

        return () => {
            clearTimeout(timer);
        };
    }, [ value, delay ]);

    return settled;
}
