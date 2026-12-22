import Badge from '@/components/ui/Badge';
import ButtonLink from '@/components/ui/ButtonLink';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import LostReel from './LostReel';
import StateLayout, { STATE_BADGE, StateText } from './StateLayout';

// Сторінка «не знайдено» (spec app-shell «Not-found page», D5; баги 4.3, 6.3):
// невідома адреса (`notFoundComponent` кореня) і `notFound()` з даних
// (`defaultNotFoundComponent` роутера) — і в SSR, і при клієнтському
// переході. Статус 404 документу ставить Start.
export default function NotFoundPage() {
    return (
        <StateLayout backdrop={ <LostReel /> }>
            <div className="flex flex-col items-center gap-5">
                <Badge
                    tone="accent"
                    size="sm"
                    className={ STATE_BADGE }
                >
                    { m.label_error() }
                </Badge>
                <h1
                    className={
                        cn([
                            'font-display text-104 leading-[0.9] font-extrabold',
                            'md:text-120',
                            'lg:text-168'
                        ])
                    }
                >
                    404
                </h1>
            </div>
            <StateText
                title={ m.page_not_found_title() }
                description={ m.page_not_found_description() }
            />
            <ButtonLink
                to="/"
                className="md:w-auto"
                block
            >
                { m.action_back_home() }
            </ButtonLink>
        </StateLayout>
    );
}
