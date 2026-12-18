import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

// Стани списку в попапі (D10) — спільні для трендів і прев'ю.

// Рядки заввишки як `SearchRow`: картинка 66, падінги й рамка.
export function RowsSkeleton() {
    return (
        <div
            data-testid="search-rows-skeleton"
            className="flex flex-col gap-2"
        >
            { [ 1, 2, 3, 4 ].map(row => (
                <Skeleton
                    key={ row }
                    className={
                        cn([
                            'h-21 rounded-12',
                            'md:h-23'
                        ])
                    }
                />
            )) }
        </div>
    );
}

type FailureProps = {
    onRetry: () => void
};

export function LoadFailure(props: FailureProps) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center gap-3 py-10 text-center"
        >
            <p className="text-14 text-muted">{ m.status_load_error() }</p>
            <Button
                variant="line"
                onClick={ props.onRetry }
            >
                { m.action_try_again() }
            </Button>
        </div>
    );
}
