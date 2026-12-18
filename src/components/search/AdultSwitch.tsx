import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

type Props = {
    // стан з адреси
    adult: boolean,
    // форма пошуку: без JS перемикач іде в адресу разом із запитом
    formId: string
};

// Перемикач Adult (spec «Filters during typing»; D6; дошки Search / MobileSearch).
// Нативний чекбокс із `role="switch"`: стан, Space і форма без JS — від браузера.
//
// Перехід додає запис в історію, як і вибір типу. Адреса сторінки зміниться лише
// разом із новими результатами, тож доти показуємо вибране (`picked`), а коли
// навігація завершилася — хоч би й іншою, як Back посеред завантаження, — знову
// вирішує адреса.
export default function AdultSwitch(props: Props) {
    const navigate = useNavigate({ from: '/search' });
    const [ picked, setPicked ] = useState<boolean | null>(null);

    const pick = (adult: boolean) => {
        setPicked(adult);
        void navigate({
            to: '/search',
            search: prev => ({ ...prev, adult, page: undefined })
        }).finally(() => {
            setPicked(null);
        });
    };

    return (
        <label
            className={
                cn([
                    'inline-flex h-10 cursor-pointer items-center gap-3 self-start rounded-full border border-white/10 pr-2 pl-4 text-14 font-semibold text-text/75 transition hover:border-white/20 hover:bg-white/8 hover:text-white',
                    'md:h-auto md:min-h-12.5 md:self-auto md:border-white/6 md:bg-panel md:pr-3 md:pl-5 md:hover:bg-raised'
                ])
            }
        >
            { m.filter_adult() }
            <input
                type="checkbox"
                role="switch"
                name="adult"
                value="true"
                form={ props.formId }
                checked={ picked ?? props.adult }
                className="relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-white/12 transition before:absolute before:top-1 before:left-1 before:size-4 before:rounded-full before:bg-muted before:transition checked:bg-lamp checked:before:translate-x-4 checked:before:bg-lamp-ink"
                onChange={
                    event => {
                        pick(event.target.checked);
                    }
                }
            />
        </label>
    );
}
