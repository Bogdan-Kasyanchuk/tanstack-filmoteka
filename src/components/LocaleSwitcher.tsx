import { useLocation } from '@tanstack/react-router';

import { m } from '@/paraglide/messages';
import { baseLocale, getLocale, locales, localizeHref } from '@/paraglide/runtime';

export default function LocaleSwitcher() {
    const location = useLocation();
    const target = locales.find(locale => locale !== getLocale()) ?? baseLocale;
    const code = target.toUpperCase();

    return (
        <a
            href={
                localizeHref(`${ location.pathname }${ location.searchStr }`, { locale: target })
            }
            hrefLang={ target }
            lang={ target }
            aria-label={ `${ code } — ${ m.language_name({}, { locale: target }) }` }
            className="inline-flex size-10 items-center justify-center rounded-12 border border-white/10 bg-white/8 text-14 font-bold"
        >
            { code }
        </a>
    );
}