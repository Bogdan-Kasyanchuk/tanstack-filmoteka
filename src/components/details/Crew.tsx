import { useHydrated } from '@tanstack/react-router';
import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import PersonRow from '@/components/ui/PersonRow';
import cn from '@/lib/cn';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { CrewDepartment as Department } from '@/tmdb/schemas/details';

import DetailsSection from './DetailsSection';
import { orderDepartments } from './orderDepartments';

type Props = {
    crew: Department[]
};

// Згорнута секція — чотири відділи (перший ряд на xl) по три людини. Це і є
// все, що стоїть у DOM, доки не натиснуто «Show more».
const DEPARTMENTS = 4;
const VISIBLE = 3;

const LIST = 'flex flex-col gap-3';

// Crew (spec «Cast and crew»; page-movie-tv-details, D10; gallery-viewer-and-crew,
// D6): відділи TMDB окремо (Directing, Writing, Production першими), у відділі
// людина один раз з посадами через кому. Колонки 1 / md 2 / lg 3 / xl 4 (≈ 260+
// на ширині контенту) з gap 32/40, на mobile — стовпчик з gap 20.
//
// - Згорнута секція — три ряди людей. Від md — перший ряд відділів, на mobile —
//   перші троє підряд: у відділі одна людина — далі двоє з наступного. У DOM —
//   найширший вигляд, 4 × 3; зайве з нього на вужчих екранах ховає
//   `crew-folded` (app.css; числа колонок там ті самі), на mobile — за
//   `data-fold-mobile`. Обидва — з даних, тож HTML сервера й браузера той самий.
// - Решту додає одна кнопка «Show more» / «Show less» (як «Load more»: по
//   центру, mobile — на всю ширину): у фільмі бувають сотні людей, і приховані
//   стилями вони однаково коштували б DOM і гідратації (O16).
// - Без JS кнопки немає, тож решта — в `<noscript>`: люди відділу другим
//   списком, а відділи — прямо в сітці (`NO_SCRIPT_CSS` кореня дає йому
//   `display: contents` і знімає приховування з `[data-collapsible]`). React
//   рендерить його вміст лише на сервері, а браузер з JS бачить там текст.
// - Кнопка — після гідратації; на ширинах, де ховати нічого, її немає.
export default function Crew(props: Props) {
    const id = useId();
    const hydrated = useHydrated();
    const [ expanded, setExpanded ] = useState(false);
    const departments = orderDepartments(props.crew);
    const count = departments.length;
    // Місце першої людини відділу в загальному порядку — для mobile.
    const starts = departments.map((_, index) => {
        return departments.slice(0, index).reduce((sum, department) => sum + department.people.length, 0);
    });
    const total = departments.reduce((sum, department) => sum + department.people.length, 0);
    const long = departments.some(department => department.people.length > VISIBLE);
    // Що ховається на кожній ширині: mobile — люди за трійкою; від md — відділи
    // поза першим рядом (2 / 3 / 4 колонки) і люди відділу за трійкою.
    const folds = {
        mobile: total > VISIBLE,
        md: long || count > 2,
        lg: long || count > 3,
        xl: long || count > 4
    };
    const collapsible = folds.mobile || folds.md;
    const restDepartments = departments.slice(DEPARTMENTS);

    return (
        <DetailsSection
            id="crew"
            title={ m.section_crew() }
        >
            <div
                id={ id }
                data-collapsible={ collapsible ? '' : undefined }
                className={
                    cn(
                        [
                            'grid gap-5',
                            'md:grid-cols-2 md:gap-x-10 md:gap-y-8',
                            'lg:grid-cols-3',
                            'xl:grid-cols-4'
                        ],
                        { 'crew-folded': collapsible && !expanded }
                    )
                }
            >
                { departments.slice(0, DEPARTMENTS).map((department, index) => {
                    const rest = department.people.slice(VISIBLE);

                    return (
                        <div
                            key={ department.department }
                            data-fold-mobile={ starts[ index ]! >= VISIBLE ? '' : undefined }
                        >
                            <DepartmentTitle department={ department } />
                            <ul className={ LIST }>
                                { department.people.slice(0, VISIBLE).map((person, place) => (
                                    <li
                                        key={ person.key }
                                        data-fold-mobile={ starts[ index ]! + place >= VISIBLE ? '' : undefined }
                                    >
                                        <CrewRow person={ person } />
                                    </li>
                                )) }
                                { expanded ? <RestRows people={ rest } /> : null }
                            </ul>
                            { rest.length > 0 ? (
                                <noscript>
                                    <ul className={ cn(LIST, 'mt-3') }>
                                        <RestRows people={ rest } />
                                    </ul>
                                </noscript>
                            ) : null }
                        </div>
                    );
                }) }
                { expanded ? <RestDepartments departments={ restDepartments } /> : null }
                { restDepartments.length > 0 ? (
                    <noscript>
                        <RestDepartments departments={ restDepartments } />
                    </noscript>
                ) : null }
            </div>
            { hydrated && collapsible ? (
                <div
                    className={
                        cn(
                            [
                                'mt-5 flex justify-center',
                                'md:mt-8'
                            ],
                            {
                                'max-md:hidden': !folds.mobile,
                                'md:hidden': !folds.md,
                                'lg:hidden': !folds.lg,
                                'xl:hidden': !folds.xl
                            }
                        )
                    }
                >
                    <Button
                        variant="line"
                        expanded={ expanded }
                        controls={ id }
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
        </DetailsSection>
    );
}

function DepartmentTitle(props: { department: Department }) {
    return (
        <h3 className="mb-3 text-12 font-semibold tracking-[0.06em] text-muted uppercase">
            { departmentLabel(props.department.department) }
        </h3>
    );
}

function CrewRow(props: { person: Department[ 'people' ][ number ] }) {
    return (
        <PersonRow
            person={ props.person }
            subtitle={ props.person.jobs.length > 0 ? props.person.jobs.join(', ') : null }
        />
    );
}

function RestRows(props: { people: Department[ 'people' ] }) {
    return props.people.map(person => (
        <li
            key={ person.key }
            className="crew-lazy"
        >
            <CrewRow person={ person } />
        </li>
    ));
}

function RestDepartments(props: { departments: Department[] }) {
    return props.departments.map(department => (
        <div key={ department.department }>
            <DepartmentTitle department={ department } />
            <ul className={ LIST }>
                <RestRows people={ department.people } />
            </ul>
        </div>
    ));
}
