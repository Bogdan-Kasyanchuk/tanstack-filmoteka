import { useEffect, useState } from 'react';

import { ArrowUp } from '@/components/icons';
import { iconButtonClasses } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import { TOP_SENTINEL_ID, scrollToTop } from './topAnchor';

type Props = {
    // `floating` — плаваюча кнопка desktop; `inline` — у футері на mobile.
    variant: 'floating' | 'inline'
};

// «Нагору» (spec app-shell «Scroll to top», D12; O12). Посилання на `#top`:
// без JS воно просто працює. Плаваюча кнопка з'являється, коли `TopSentinel`
// зник з екрана: один `IntersectionObserver` замість стану на кожен піксель
// скролу (старий `useWindowScroll`).
export default function ScrollToTop(props: Props) {
    const label = m.a11y_scroll_to_top();

    if (props.variant === 'inline') {
        return (
            <a
                href="#top"
                aria-label={ label }
                className={ iconButtonClasses('round', 'md:hidden') }
                onClick={ scrollToTop }
            >
                <ArrowUp />
            </a>
        );
    }

    return (
        <>
            <FloatingButton label={ label } />
            { /* Без JS спостерігача немає — тоді кнопка видима завжди. */ }
            <noscript>
                <a
                    href="#top"
                    aria-label={ label }
                    className={ floatingClasses(true) }
                >
                    <ArrowUp />
                </a>
            </noscript>
        </>
    );
}

type FloatingProps = {
    label: string
};

function FloatingButton(props: FloatingProps) {
    const [ visible, setVisible ] = useState(false);

    useEffect(() => {
        const sentinel = document.getElementById(TOP_SENTINEL_ID);

        if (!sentinel) {
            return;
        }

        const observer = new IntersectionObserver(entries => {
            setVisible(entries.every(entry => !entry.isIntersecting));
        });

        observer.observe(sentinel);

        return () => {
            observer.disconnect();
        };
    }, []);

    return (
        <a
            href="#top"
            aria-label={ props.label }
            data-visible={ visible }
            className={ floatingClasses(visible) }
            onClick={ scrollToTop }
        >
            <ArrowUp />
        </a>
    );
}

// Прихована — `invisible`: поза порядком Tab і деревом доступності.
function floatingClasses(visible: boolean) {
    return iconButtonClasses(
        'round',
        cn(
            [
                'fixed right-5 bottom-5 z-20 hidden',
                'md:flex'
            ],
            { 'invisible opacity-0': !visible }
        )
    );
}
