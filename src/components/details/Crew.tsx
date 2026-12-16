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

// Скільки людей видно в згорнутій секції: від md — у кожному відділі першого
// ряду (те саме число, що в утиліті `crew-folded`, app.css: `nth-child(n + 4)`
// ховає з четвертого), на mobile — разом, підряд з відділів.
const VISIBLE = 3;

// Crew (spec «Cast and crew»; D10): відділи TMDB окремо (Directing, Writing,
// Production першими), у відділі людина один раз з посадами через кому.
// Колонки 1 / md 2 / lg 3 / xl 4 (≈ 260+ на ширині контенту) з gap 32/40, на
// mobile — стовпчик з gap 20.
//
// Секція згорнута до трьох рядів людей. Від md — перший ряд відділів, у
// кожному по три (`crew-folded` в app.css — числа колонок там ті самі). На
// mobile відділи стовпчиком, тож видно перших трьох людей підряд: у відділі
// одна людина — далі двоє з наступного. Їх позначає `data-fold-mobile` (людей
// за трійкою і відділи, що цілком за нею) — з даних, тож HTML сервера й
// браузера той самий. Одна кнопка «Show more» / «Show less» під сіткою (як
// «Load more»: по центру, mobile — на всю ширину) розгортає все. Уся розмітка
// в DOM, ховають лише стилі, тож пошук по сторінці й SEO бачать усіх. Кнопка
// — після гідратації; на ширинах, де ховати нічого, її немає. Без JS
// `<noscript>`-стиль кореня знімає приховування з `[data-collapsible]`, як
// обрізання з `ExpandableText`.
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
                { departments.map((department, index) => (
                    <div
                        key={ department.department }
                        data-fold-mobile={ starts[ index ]! >= VISIBLE ? '' : undefined }
                    >
                        <h3 className="mb-3 text-12 font-semibold tracking-[0.06em] text-muted uppercase">
                            { departmentLabel(department.department) }
                        </h3>
                        <ul className="flex flex-col gap-3">
                            { department.people.map((person, place) => (
                                <li
                                    key={ person.key }
                                    data-fold-mobile={ starts[ index ]! + place >= VISIBLE ? '' : undefined }
                                >
                                    <PersonRow
                                        person={ person }
                                        subtitle={ person.jobs.length > 0 ? person.jobs.join(', ') : null }
                                    />
                                </li>
                            )) }
                        </ul>
                    </div>
                )) }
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
