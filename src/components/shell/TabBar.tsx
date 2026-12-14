import { Link } from '@tanstack/react-router';

import { Home } from '@/components/icons';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import { HOME_ACTIVE, NAV_ITEMS, SECTION_ACTIVE } from './navItems';

const TABS = [
    { to: '/', label: m.nav_home, icon: Home, active: HOME_ACTIVE },
    ...NAV_ITEMS.map(item => ({ to: item.to, label: item.shortLabel, icon: item.icon, active: SECTION_ACTIVE }))
] as const;

// Таб-бар mobile (spec app-shell «Main navigation», дошка MobileMovies):
// fixed знизу до md, Home першим. Поточний — білий підпис і іконка лампою.
// Нижній відступ — з `safe-area-inset-bottom` (індикатор додому на iPhone).
export default function TabBar() {
    return (
        <nav
            aria-label={ m.a11y_main_navigation() }
            className={
                cn([
                    'fixed inset-x-0 bottom-0 z-30 flex border-t border-white/8 bg-surface/92 px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-xl',
                    'md:hidden'
                ])
            }
        >
            { TABS.map(tab => (
                <Link
                    key={ tab.to }
                    to={ tab.to }
                    activeOptions={ tab.active }
                    className="group flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-12 text-12 font-bold text-muted transition hover:text-white data-[status=active]:text-white"
                >
                    <tab.icon className="group-data-[status=active]:text-lamp" />
                    { tab.label() }
                </Link>
            )) }
        </nav>
    );
}
