import cn from '@/lib/cn';
import { initials } from '@/lib/initials';

type Props = {
    name: string
};

// Ініціали замість фото людини (D7). Приховані: ім'я вже є в підписі картки.
export default function Initials(props: Props) {
    return (
        <span
            aria-hidden="true"
            className={
                cn([
                    'flex size-full items-center justify-center bg-linear-160 from-raised to-surface text-20 font-bold text-muted',
                    'md:text-32'
                ])
            }
        >
            { initials(props.name) }
        </span>
    );
}
