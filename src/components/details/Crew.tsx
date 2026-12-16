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

// Скільки людей кожного відділу видно в згорнутій секції — те саме число, що
// в утиліті `crew-folded` (app.css): `nth-child(n + 4)` ховає з четвертого.
const VISIBLE_PER_DEPARTMENT = 3;

// Crew (spec «Cast and crew»; D10): відділи TMDB окремо (Directing, Writing,
// Production першими), у відділі людина один раз з посадами через кому.
// Колонки 1 / md 2 / lg 3 / xl 4 (≈ 260+ на ширині контенту) з gap 32/40, на
// mobile — стовпчик з gap 20.
//
// Секція згорнута до трьох рядів людей: перший ряд відділів, у кожному по три
// (`crew-folded` в app.css — числа колонок там ті самі). Одна кнопка «Show
// more» / «Show less» під сіткою (як «Load more»: по центру, mobile — на всю
// ширину) розгортає все. Уся розмітка в DOM, ховають
// лише стилі, тож пошук по сторінці й SEO бачать усіх. Кнопка — після
// гідратації; на ширинах, де ховати нічого (усі відділи в першому ряду й не
// довші за три), її немає. Без JS `<noscript>`-стиль кореня знімає
// приховування з `[data-collapsible]`, як обрізання з `ExpandableText`.
export default function Crew(props: Props) {
    const id = useId();
    const hydrated = useHydrated();
    const [ expanded, setExpanded ] = useState(false);
    const departments = orderDepartments(props.crew);
    const count = departments.length;
    const long = departments.some(department => department.people.length > VISIBLE_PER_DEPARTMENT);
    const collapsible = long || count > 1;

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
                { departments.map(department => (
                    <div key={ department.department }>
                        <h3 className="mb-3 text-12 font-semibold tracking-[0.06em] text-muted uppercase">
                            { departmentLabel(department.department) }
                        </h3>
                        <ul className="flex flex-col gap-3">
                            { department.people.map(person => (
                                <li key={ person.key }>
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
                                'md:hidden': !long && count <= 2,
                                'lg:hidden': !long && count <= 3,
                                'xl:hidden': !long && count <= 4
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
