import { useHydrated } from '@tanstack/react-router';
import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import { CONTAINER } from '@/components/ui/classes';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Person } from '@/tmdb/schemas/person';

import CareerMap from './CareerMap';
import CreditRow from './CreditRow';
import { type Credit, type CreditGroup, filmographyGroups } from './filmographyGroups';

// Скільки записів відділу видно спершу: 4 ряди по 3 на xl.
const VISIBLE = 12;

// Колонки 1 / md 2 (рішення користувача 2026-12-18) / xl 3.
const LIST = cn([
    'grid gap-2',
    'md:grid-cols-2 md:gap-3',
    'xl:grid-cols-3'
]);

type Props = {
    person: Person
};

// Filmography (spec «Filmography by department», «Long departments are folded»;
// page-person, D4; дошки Person / MobilePerson): списки за відділами, у
// кожного свій стан «Show more».
//
// Між h2 і списками — карта кар'єри (`CareerMap`): наочний підсумок, у якому
// немає нічого, чого не було б у списках.
export default function Filmography(props: Props) {
    const titleId = useId();
    const groups = filmographyGroups(props.person);

    if (groups.length === 0) {
        return null;
    }

    return (
        <section
            aria-labelledby={ titleId }
            className={ CONTAINER }
        >
            <CareerMap
                groups={ groups }
                title={ <SectionTitle id={ titleId }>{ m.section_filmography() }</SectionTitle> }
            />
            <div className="flex flex-col gap-5">
                { groups.map(group => (
                    <Department
                        key={ group.key }
                        group={ group }
                    />
                )) }
            </div>
        </section>
    );
}

// Відділ: h3 з кількістю й список.
//
// - Згорнуто — у DOM лише перші 12 рядків, а не всі зі схованими стилями:
//   бувають 500+ рядків, і кожен — посилання роутера й картинка (O16). Так само
//   згорнутий Crew на сторінках деталей.
// - Без JS кнопки немає, тож решта рядків — у `<noscript>` другим списком.
//   React рендерить його вміст лише на сервері, а браузер з JS бачить там
//   текст: ні DOM, ні запитів по постери.
// - Кнопка — після гідратації, та сама в обох станах: фокус лишається на ній.
function Department(props: { group: CreditGroup }) {
    const headingId = useId();
    const listId = useId();
    const hydrated = useHydrated();
    const [ expanded, setExpanded ] = useState(false);
    const credits = props.group.credits;
    const rest = credits.slice(VISIBLE);

    return (
        <div>
            <h3
                id={ headingId }
                className={
                    cn([
                        'mb-3 text-20 font-bold',
                        'md:text-24'
                    ])
                }
            >
                { departmentLabel(props.group.department) }
                { ' ' }
                <span className="text-dim">{ formatNumber(credits.length, getLocale()) }</span>
            </h3>
            <ul
                id={ listId }
                aria-labelledby={ headingId }
                className={ LIST }
            >
                <Rows credits={ credits.slice(0, VISIBLE) } />
                { expanded ? (
                    <Rows
                        credits={ rest }
                        lazy
                    />
                ) : null }
            </ul>
            { rest.length > 0 ? (
                <noscript>
                    <ul
                        aria-labelledby={ headingId }
                        className={
                            cn([
                                LIST,
                                'mt-2',
                                'md:mt-3'
                            ])
                        }
                    >
                        <Rows
                            credits={ rest }
                            lazy
                        />
                    </ul>
                </noscript>
            ) : null }
            { hydrated && rest.length > 0 ? (
                <div className="mt-5 flex justify-center">
                    <Button
                        variant="line"
                        expanded={ expanded }
                        controls={ listId }
                        className={
                            cn([
                                'w-full',
                                'md:w-auto'
                            ])
                        }
                        onClick={ () => {
                            setExpanded(value => !value);
                        } }
                    >
                        { expanded ? m.action_show_less() : m.action_show_more() }
                    </Button>
                </div>
            ) : null }
        </div>
    );
}

function Rows(props: { credits: Credit[], lazy?: boolean }) {
    return props.credits.map(credit => (
        <li
            key={ credit.card.key }
            className={ cn('flex min-w-0', { 'credit-lazy': props.lazy }) }
        >
            <CreditRow credit={ credit } />
        </li>
    ));
}
