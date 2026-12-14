import cn from '@/lib/cn';

type Props = {
    className?: string
};

// Скелетон (D8): переливання `shimmer` з дошок, під `reduce` — нерухомий
// (глобальне правило app.css). Розмір і форму задає місце показу.
export default function Skeleton(props: Props) {
    return (
        <div
            aria-hidden="true"
            className={ cn('animate-shimmer rounded-8 bg-linear-to-r from-panel via-raised to-panel bg-size-[400px_100%]', props.className) }
        />
    );
}
