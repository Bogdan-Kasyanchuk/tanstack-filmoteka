import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge знає лише стандартні шкали Tailwind. Без цього розширення
// `text-14` він сприйняв би як колір і викинув би разом із `text-muted`,
// а `rounded-12` і `rounded-16` не вважав би конфліктом.
// Значення — ті самі, що `--text-*` і `--radius-*` в app.css (тест cn.test.ts).
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: [ '10', '12', '14', '16', '20', '24', '32', '36', '44', '48', '56', '72', '88', '120' ],
            radius: [ '8', '12', '16' ]
        }
    }
});

export default function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
