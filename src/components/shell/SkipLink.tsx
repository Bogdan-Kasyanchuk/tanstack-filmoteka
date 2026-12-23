import { m } from '@/paraglide/messages';

import { CONTENT_ID } from './topAnchor';

// «Skip to content» (polish-a11y-perf, D5; spec app-shell) — перше посилання
// документа, видиме лише з фокусом, поверх хедера (`z-30`). Звичайний `<a>`:
// працює без JS, а відступ під хедер дає `scroll-padding-top` кореня.
export default function SkipLink() {
    return (
        <a
            href={ `#${ CONTENT_ID }` }
            className="fixed top-2.5 left-5 z-40 flex h-10 items-center rounded-12 bg-lamp px-6 text-16 font-bold text-lamp-ink not-focus:sr-only"
        >
            { m.a11y_skip_to_content() }
        </a>
    );
}
