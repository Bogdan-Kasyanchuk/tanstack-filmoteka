import { useHydrated } from '@tanstack/react-router';

import Button from '@/components/ui/Button';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

type Props = {
    // Є що показати далі: наступна сторінка TMDB чи ще не показані відгуки.
    canLoad: boolean,
    // Наступна сторінка вже йде.
    loading: boolean,
    // Наступна сторінка не прийшла (`isFetchNextPageError`, баг 4.1).
    failed: boolean,
    onLoad: () => void
};

// Низ секції з дотягуванням — Recommendations і Reviews (D3, D4; дошки Detail
// і MobileDetail: desktop — кнопка по центру через 32, mobile — на всю ширину
// через 20).
//
// - Помилка не ховає показане: секція лишає сітку, тут — повідомлення й повтор.
//   Повтор — та сама дія: лише наступна сторінка, а не `refetch()` усіх.
// - «Load more» — лише після гідратації: без JS кнопка нічого б не зробила.
export default function LoadMore(props: Props) {
    const hydrated = useHydrated();

    if (props.failed) {
        return (
            <div
                className={
                    cn([
                        'mt-5 flex flex-col items-center gap-3 text-center',
                        'md:mt-8'
                    ])
                }
            >
                <p className="text-14 text-muted">{ m.status_load_more_error() }</p>
                <Button
                    variant="line"
                    loading={ props.loading }
                    onClick={ props.onLoad }
                >
                    { m.action_try_again() }
                </Button>
            </div>
        );
    }

    if (!hydrated || !props.canLoad) {
        return null;
    }

    return (
        <div
            className={
                cn([
                    'mt-5 flex justify-center',
                    'md:mt-8'
                ])
            }
        >
            <Button
                variant="line"
                loading={ props.loading }
                className={
                    cn([
                        'w-full',
                        'md:w-auto'
                    ])
                }
                onClick={ props.onLoad }
            >
                { m.action_load_more() }
            </Button>
        </div>
    );
}
