import { arrow, autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { useQuery } from '@tanstack/react-query';
import { useHydrated } from '@tanstack/react-router';
import { type RefObject, useEffect, useId, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import ExpandableText from '@/components/ui/ExpandableText';
import { breakpoints } from '@/lib/breakpoints';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { organizationQueryOptions } from '@/tmdb/organization';
import type { Organization } from '@/tmdb/schemas/organization';

// Стрілка — квадрат 12, повернутий на 45°: над панеллю виступає половина
// діагоналі, тож відступ від кнопки — 8 + 6.
const ARROW = 12;
const GAP = 8 + ARROW / 2;
// Ширина панелі від md; на mobile — ширина картки (дошки Detail / MobileDetail).
const WIDTH = 320;
// Панель не підходить до краю вікна ближче за падінг контейнера.
const EDGE = 20;

type Props = {
    kind: Organization[ 'kind' ],
    id: number,
    name: string,
    // Картка організації: на mobile панель бере її ширину
    cardRef: RefObject<HTMLElement | null>
};

function OrganizationData(props: { organization: Organization }) {
    const organization = props.organization;
    const fields = [
        organization.homepage ? {
            label: m.field_website(),
            value: (
                <a
                    href={ organization.homepage }
                    target="_blank"
                    rel="noreferrer"
                    className="text-lamp underline-offset-4 hover:underline"
                >
                    { organization.homepage }
                </a>
            )
        } : null,
        organization.headquarters ? { label: m.field_headquarters(), value: organization.headquarters } : null,
        organization.parentCompany ? { label: m.field_parent_company(), value: organization.parentCompany } : null
    ].filter(field => field !== null);

    if (fields.length === 0 && !organization.description) {
        return <p className="text-muted">{ m.status_no_data() }</p>;
    }

    return (
        <>
            { fields.length > 0 ? (
                <dl className="flex flex-col gap-3">
                    { fields.map(field => (
                        <div
                            key={ field.label }
                            className="flex flex-col gap-1"
                        >
                            <dt className="text-12 font-medium text-muted">{ field.label }</dt>
                            <dd className="font-bold wrap-anywhere">{ field.value }</dd>
                        </div>
                    )) }
                </dl>
            ) : null }
            { organization.description ? (
                <ExpandableText
                    lines={ 4 }
                    className="leading-[1.6] text-text/80"
                >
                    { organization.description }
                </ExpandableText>
            ) : null }
        </>
    );
}

// Попап організації (spec «Networks and production companies»; D7).
//
// - Кнопка «i» з `popoverTarget` і панель `popover="auto"`: Esc, клік поза
//   панеллю й «відкритий лише один» дає браузер. `aria-expanded` ставимо самі
//   з події `toggle` — за ним фарбується відкрита «i».
// - Позиція — `@floating-ui/dom` на час, поки панель відкрита (`autoUpdate`):
//   anchor positioning у Firefox немає.
// - Дані — лише після першого відкриття (`enabled: opened`); `opened` не
//   скидається, тож повторне відкриття бере кеш.
// - Кнопки до гідратації немає: без JS даних не завантажити.
export default function OrganizationPopover(props: Props) {
    const hydrated = useHydrated();
    const panelId = useId();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const arrowRef = useRef<HTMLSpanElement>(null);
    const stopRef = useRef<(() => void) | null>(null);
    const [ open, setOpen ] = useState(false);
    const [ opened, setOpened ] = useState(false);
    const query = useQuery({
        ...organizationQueryOptions({ kind: props.kind, id: props.id, locale: getLocale() }),
        enabled: opened
    });

    useEffect(() => {
        return () => {
            stopRef.current?.();
        };
    }, []);

    const position = () => {
        const button = buttonRef.current;
        const panel = panelRef.current;
        const arrowElement = arrowRef.current;

        if (!button || !panel || !arrowElement) {
            return;
        }

        const wide = window.matchMedia(`(min-width: ${ breakpoints.md }px)`).matches;
        const cardWidth = props.cardRef.current?.getBoundingClientRect().width;

        panel.style.width = `${ wide || !cardWidth ? WIDTH : cardWidth }px`;

        void computePosition(button, panel, {
            placement: 'bottom',
            strategy: 'fixed',
            middleware: [
                offset(GAP),
                flip({ padding: EDGE }),
                shift({ padding: EDGE }),
                arrow({ element: arrowElement, padding: 12 })
            ]
        }).then(result => {
            const below = result.placement.startsWith('bottom');

            Object.assign(panel.style, { left: `${ result.x }px`, top: `${ result.y }px` });
            Object.assign(arrowElement.style, {
                left: `${ result.middlewareData.arrow?.x ?? 0 }px`,
                top: below ? `${ -ARROW / 2 }px` : '',
                bottom: below ? '' : `${ -ARROW / 2 }px`
            });
            arrowElement.dataset.side = below ? 'top' : 'bottom';
        });
    };

    if (!hydrated) {
        return null;
    }

    return (
        <>
            <button
                ref={ buttonRef }
                type="button"
                popoverTarget={ panelId }
                aria-label={ m.a11y_about({ name: props.name }) }
                aria-expanded={ open }
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-white/20 text-14 leading-none font-bold text-text/90 transition hover:bg-white/10 aria-expanded:border-white aria-expanded:bg-white aria-expanded:text-bg"
            >
                i
            </button>
            <div
                ref={ panelRef }
                id={ panelId }
                popover="auto"
                role="dialog"
                aria-label={ m.a11y_about({ name: props.name }) }
                className="fixed inset-auto m-0 flex-col gap-3 overflow-visible rounded-12 border-0 bg-raised p-4 text-14 font-normal text-text shadow-popover open:flex"
                onToggle={ event => {
                    const isOpen = event.newState === 'open';

                    setOpen(isOpen);
                    stopRef.current?.();
                    stopRef.current = null;

                    if (isOpen) {
                        setOpened(true);

                        if (buttonRef.current && panelRef.current) {
                            stopRef.current = autoUpdate(buttonRef.current, panelRef.current, position);
                        }
                    }
                } }
            >
                <span
                    ref={ arrowRef }
                    aria-hidden="true"
                    className="absolute size-3 rotate-45 bg-raised shadow-[-1px_-1px_0_rgb(255_255_255/0.12)] data-[side=bottom]:shadow-[1px_1px_0_rgb(255_255_255/0.12)]"
                />
                { query.isLoading ? <p className="text-muted">{ m.status_loading() }</p> : null }
                { query.isError ? (
                    <>
                        <p className="text-muted">{ m.status_load_error() }</p>
                        <Button
                            variant="ghost"
                            className="self-start"
                            onClick={ () => {
                                void query.refetch();
                            } }
                        >
                            { m.action_try_again() }
                        </Button>
                    </>
                ) : null }
                { query.isSuccess ? <OrganizationData organization={ query.data } /> : null }
            </div>
        </>
    );
}
