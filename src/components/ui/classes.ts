import cn from '@/lib/cn';

// Класи кнопок з дошки UI kit (app-shell-design-system, D8) — функції, а не
// компоненти: ті самі класи потрібні `<button>`, `<Link>` роутера і `<a>`.
// Стани з журналу: hover — світліше (primary — `brightness(1.12)`), pressed —
// ще світліше / темніше, disabled — `.4`; фокус — глобальна біла обводка
// `:focus-visible` з app.css.

// Контейнер контенту: 1280 + падінги 20 — по ньому вирівняні хедер, сторінки
// й футер (spec app-shell: «вміст хедера по лінії контенту сторінки»).
export const CONTAINER = 'mx-auto w-full max-w-330 px-5';

export type ButtonVariant = 'primary' | 'ghost' | 'line';

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-lamp text-lamp-ink hover:brightness-112 active:brightness-90',
    ghost: 'bg-white/10 text-white hover:bg-white/16 active:bg-white/22',
    line: 'border border-white/14 text-white hover:border-white/24 hover:bg-white/6 active:bg-white/10'
};

type ButtonOptions = {
    variant?: ButtonVariant,
    // На всю ширину контейнера — кнопки дій на mobile.
    block?: boolean,
    className?: string
};

export function buttonClasses(options: ButtonOptions = {}) {
    return cn(
        [
            'relative inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-12 px-6 text-16 font-bold whitespace-nowrap transition',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:brightness-100',
            VARIANTS[ options.variant ?? 'primary' ]
        ],
        { 'w-full': options.block },
        options.className
    );
}

export type IconButtonShape = 'square' | 'round';

const SHAPES: Record<IconButtonShape, string> = {
    // Хедер: пошук, мова.
    square: 'rounded-12 text-text hover:text-white',
    // Стрілки каруселей, «нагору», закрити.
    round: 'rounded-full text-white backdrop-blur-md disabled:opacity-30'
};

export function iconButtonClasses(shape: IconButtonShape = 'square', className?: string) {
    return cn(
        [
            'inline-flex size-10 shrink-0 items-center justify-center border border-white/10 bg-white/8 transition hover:bg-white/16 active:bg-white/22',
            'disabled:cursor-not-allowed disabled:hover:bg-white/8',
            SHAPES[ shape ]
        ],
        className
    );
}
