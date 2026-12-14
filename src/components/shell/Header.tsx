import { Link } from '@tanstack/react-router';

import { Search } from '@/components/icons';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import { CONTAINER } from '@/components/ui/classes';
import IconLink from '@/components/ui/IconLink';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import Logo, { LOGO_TEXT } from './Logo';
import { NAV_ITEMS, SECTION_ACTIVE } from './navItems';
import ProgressBar from './ProgressBar';

// Хедер (spec app-shell «Shell on every page», дошки Movies / MobileMovies):
// 60, прилиплий, з розмиттям. Лого → меню (від md) → пошук і мова справа.
// Без даних і без коду, що кидає: над shell немає межі помилки (D1).
export default function Header() {
    return (
        <header className="sticky top-0 z-30 h-15 border-b border-white/6 bg-bg/55 backdrop-blur-lg">
            <div
                className={
                    cn([
                        CONTAINER,
                        'flex h-full items-center gap-2',
                        'md:gap-8'
                    ])
                }
            >
                <Link
                    to="/"
                    className={ cn(LOGO_TEXT, 'rounded-8') }
                >
                    <Logo />
                </Link>

                <nav
                    aria-label={ m.a11y_main_navigation() }
                    className={
                        cn([
                            'hidden',
                            'md:flex md:flex-wrap md:gap-1'
                        ])
                    }
                >
                    { NAV_ITEMS.map(item => (
                        <Link
                            key={ item.to }
                            to={ item.to }
                            activeOptions={ SECTION_ACTIVE }
                            className="inline-flex h-10 items-center rounded-full px-3 text-16 font-semibold text-muted transition hover:bg-white/6 hover:text-white data-[status=active]:bg-white/8 data-[status=active]:text-white"
                        >
                            { item.label() }
                        </Link>
                    )) }
                </nav>

                <div className="ml-auto flex items-center gap-2">
                    { /* Зміна 11 зробить з неї кнопку попапа пошуку, лишивши посилання fallback'ом без JS. */ }
                    <IconLink
                        to="/search"
                        label={ m.a11y_search_open() }
                    >
                        <Search />
                    </IconLink>
                    <LocaleSwitcher />
                </div>
            </div>

            <ProgressBar />
        </header>
    );
}
