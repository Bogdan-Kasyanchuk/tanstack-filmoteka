import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge знає лише стандартні шкали Tailwind. Без цього розширення
// `text-14` він сприйняв би як колір і викинув би разом із `text-muted`,
// а `rounded-12` і `rounded-16` не вважав би конфліктом.
// Тіні так само: `shadow-poster` без розширення він вважав би кольором тіні
// й не замінив би ним `shadow-lg`.
// Значення — ті самі, що `--text-*`, `--radius-*` і `--shadow-*` в app.css (тест cn.test.ts).
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: [ '10', '12', '14', '16', '20', '24', '28', '32', '36', '42', '44', '48', '56', '72', '88', '104', '120', '168' ],
            radius: [ '8', '12', '16' ],
            shadow: [ 'poster', 'poster-lit', 'lamp', 'ring-poster', 'ring-poster-lit', 'hero-poster', 'modal', 'sheet', 'popover' ]
        }
    }
});

export default function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
