import { useLocation } from '@tanstack/react-router';

import { iconButtonClasses } from '@/components/ui/classes';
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
            className={ iconButtonClasses('square', 'text-14 font-bold') }
        >
            { code }
        </a>
    );
}