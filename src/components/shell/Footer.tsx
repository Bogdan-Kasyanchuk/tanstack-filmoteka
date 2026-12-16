import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import Logo, { LOGO_TEXT } from './Logo';
import ScrollToTop from './ScrollToTop';

// Футер (дошки Movies / MobileMovies): лого й атрибуція TMDB. На mobile —
// стовпчик з «нагору» поруч з лого і нижнім відступом під таб-бар
// (59 + 20) та `safe-area-inset-bottom`, щоб останній рядок не ховався.
export default function Footer() {
    return (
        <footer className="mt-10 border-t border-white/6">
            <div
                className={
                    cn([
                        CONTAINER,
                        'flex flex-col gap-4 pt-5 pb-[calc(--spacing(19.75)+env(safe-area-inset-bottom))] text-14 leading-normal text-muted',
                        'md:flex-row md:flex-wrap md:items-center md:gap-x-8 md:pb-5'
                    ])
                }
            >
                <div className="flex items-center justify-between gap-4">
                    <span className={ LOGO_TEXT }>
                        <Logo />
                    </span>
                    <ScrollToTop variant="inline" />
                </div>
                <p
                    className={
                        cn([
                            'text-pretty',
                            'md:ml-auto'
                        ])
                    }
                >
                    { m.label_tmdb_attribution() }
                </p>
            </div>
        </footer>
    );
}
