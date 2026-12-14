import Skeleton from '@/components/ui/Skeleton';
import cn from '@/lib/cn';

import { CARD_GRID } from './grid';

type Props = {
    count: number,
    testId?: string
};

// Скелетон сітки (D7): ті самі колонки й пропорції, що в CardGrid, прихований
// від допоміжних технологій — стан оголошує сторінка завантаження.
export default function CardGridSkeleton(props: Props) {
    return (
        <ul
            aria-hidden="true"
            data-testid={ props.testId }
            className={ CARD_GRID }
        >
            { Array.from({ length: props.count }, (_, index) => (
                <li
                    key={ index }
                    className="flex min-w-0 flex-col gap-2"
                >
                    <Skeleton className="aspect-2/3 rounded-12" />
                    <Skeleton
                        className={
                            cn([
                                'h-3 w-4/5',
                                'md:h-4'
                            ])
                        }
                    />
                    <Skeleton className="h-3 w-1/2" />
                </li>
            )) }
        </ul>
    );
}
