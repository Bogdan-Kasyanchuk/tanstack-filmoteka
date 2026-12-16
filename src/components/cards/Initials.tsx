import cn from '@/lib/cn';
import { initials } from '@/lib/initials';

type Props = {
    name: string,
    // `tile` — плитка й картка людини; `avatar` — аватар 44 рядка людини
    // (`PersonRow`, page-movie-tv-details D10): ініціали 14 на всіх ширинах.
    size?: 'tile' | 'avatar'
};

// Ініціали замість фото людини (D7). Приховані: ім'я вже є в підписі картки.
export default function Initials(props: Props) {
    return (
        <span
            aria-hidden="true"
            className={
                cn(
                    'flex size-full items-center justify-center bg-linear-160 from-raised to-surface font-bold text-muted',
                    props.size === 'avatar' ? 'text-14' : [ 'text-20', 'md:text-32' ]
                )
            }
        >
            { initials(props.name) }
        </span>
    );
}
