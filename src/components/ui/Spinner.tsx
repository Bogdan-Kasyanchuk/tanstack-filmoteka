import cn from '@/lib/cn';

type Props = {
    className?: string
};

// Спінер 16 з дошки UI kit: кільце `currentColor` з прозорим сегментом.
// Декоративний: зайнятість оголошує `aria-busy` кнопки чи `role="status"`.
export default function Spinner(props: Props) {
    return (
        <span
            aria-hidden="true"
            className={ cn('inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent', props.className) }
        />
    );
}
