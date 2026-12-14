import { Film, People, Tv } from '@/components/icons';
import { m } from '@/paraglide/messages';

// Розділи навігації (app-shell-design-system, D3): меню хедера й таб-бар
// беруть один список, таб-бар додає Home першим.
//
// Підписи — функції повідомлень, а не рядки: викликаються в момент рендеру
// (`getLocale()` на рівні модуля «заморозив» би мову першого запиту).
export const NAV_ITEMS = [
    { to: '/movies', label: m.nav_movies, shortLabel: m.nav_movies, icon: Film },
    { to: '/tv-shows', label: m.nav_tv_shows, shortLabel: m.nav_tv, icon: Tv },
    { to: '/people', label: m.nav_people, shortLabel: m.nav_people, icon: People }
] as const;

// Активність рахує `<Link>` (D3): за внутрішнім шляхом без мовного
// префікса, тож правило однакове для `/movies` і `/uk/movies` (баг 1.4).
// `exact: false` — розділ поточний і на `/movies/550`; search не враховується,
// а сам пункт веде на розділ без фільтрів.
export const SECTION_ACTIVE = { includeSearch: false } as const;
export const HOME_ACTIVE = { exact: true, includeSearch: false } as const;
