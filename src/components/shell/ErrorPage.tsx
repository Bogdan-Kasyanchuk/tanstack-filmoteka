import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { Retry } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ButtonLink from '@/components/ui/ButtonLink';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

import ReelBackdrop from './ReelBackdrop';
import StateLayout, { STATE_BADGE, StateText } from './StateLayout';

// Сторінка помилки (spec app-shell «Error page», D5; баги 4.2, 6.3).
//
// «Try again» — патерн TanStack Router для Query: межа помилок Query
// скидається при показі сторінки, а `router.invalidate()` перезапускає
// loader'и. `ensureQueryData` для запиту без даних робить новий запит —
// тому сторінка справді перезапитує дані, а не перемальовує ту саму
// помилку з кешу, як старий `reset()`.
//
// Користувачу — лише тексти з `m.*`; помилка — в консоль.
export default function ErrorPage(props: ErrorComponentProps) {
    const router = useRouter();
    const queryErrorResetBoundary = useQueryErrorResetBoundary();

    useEffect(() => {
        // eslint-disable-next-line no-console -- користувач бачить лише m.*, причина — тут
        console.error(props.error);
    }, [ props.error ]);

    useEffect(() => {
        queryErrorResetBoundary.reset();
    }, [ queryErrorResetBoundary ]);

    return (
        <StateLayout backdrop={ <ReelBackdrop /> }>
            <div
                role="alert"
                className="flex flex-col items-center gap-5"
            >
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
                            'font-display text-44 leading-[1.05] font-extrabold',
                            'md:text-56',
                            'lg:text-72'
                        ])
                    }
                >
                    { m.page_error_title() }
                </h1>
            </div>
            <StateText
                title={ m.page_error_message() }
                description={ m.page_error_description() }
            />
            <div
                className={
                    cn([
                        'flex w-full flex-col gap-3',
                        'md:w-auto md:flex-row md:flex-wrap md:justify-center'
                    ])
                }
            >
                <Button
                    icon={ <Retry /> }
                    className="md:w-auto"
                    block
                    onClick={
                        () => {
                            void router.invalidate();
                        }
                    }
                >
                    { m.action_try_again() }
                </Button>
                <ButtonLink
                    to="/"
                    variant="ghost"
                    className="md:w-auto"
                    block
                >
                    { m.action_back_home() }
                </ButtonLink>
            </div>
        </StateLayout>
    );
}
