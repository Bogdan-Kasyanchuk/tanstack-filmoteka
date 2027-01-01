import { useNavigate } from '@tanstack/react-router';
import { createClientOnlyFn } from '@tanstack/react-start';
import { type ReactNode, lazy, useState } from 'react';

import Scene from '@/components/scene/Scene';
import CountTabs from '@/components/ui/CountTabs';
import cn from '@/lib/cn';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';

import CareerMapFlat from './CareerMapFlat';
import { careerMap } from './careerMapLayout';
import type { Credit, CreditGroup } from './filmographyGroups';

const LazyCareerMapScene = lazy(createClientOnlyFn(() => import('./CareerMapScene')));

type Props = {
    // Усі відділи людини, у порядку списків.
    groups: CreditGroup[],
    // Заголовок секції: перемикач стоїть праворуч від нього.
    title: ReactNode
};

// Карта кар'єри (spec «Career map», «Career map departments»;
// 3d-person-constellation, D9; дошки Person / MobilePerson).
//
// - Для скринрідера — одне зображення з назвою. Усе, що на ньому, є й у
//   списках нижче, тож фокусу всередині немає.
// - Перемикач — у HTML сервера: якби він з'являвся після гідратації, на mobile
//   зсунулася б уся сторінка. Без JS його ховає `NO_SCRIPT_CSS`.
// - 3D-сцена на тому самому місці — лише рух і жести; на слабких пристроях
//   лишається плоска карта.
// - Жодному відділу карти не скласти — лишається самий заголовок.
export default function CareerMap(props: Props) {
    const [ selected, setSelected ] = useState<string | null>(null);
    const navigate = useNavigate();

    const onOpen = ({ card }: Credit) => {
        void navigate({ to: card.media === 'movie' ? '/movies/$id' : '/tv-shows/$id', params: { id: card.id } });
    };

    const departments = props.groups.flatMap(({ key, department, credits }) => {
        const map = careerMap(credits);

        return map ? [ { key, map, label: departmentLabel(department) } ] : [];
    });

    const current = departments.find(({ key }) => key === selected) ?? departments[ 0 ];

    if (!current) {
        return <div className="mb-5">{ props.title }</div>;
    }

    const { map, label } = current;
    const years = [ map.years[ 0 ]!.year, map.years.at(-1)!.year ];

    return (
        <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-5">
                { props.title }
                { departments.length > 1 ? (
                    <div
                        className="max-w-full min-w-0"
                        data-career-tabs
                    >
                        <CountTabs
                            label={ m.a11y_career_map_departments() }
                            value={ current.key }
                            options={ departments.map(department => ({ value: department.key, label: department.label })) }
                            onSelect={ setSelected }
                        />
                    </div>
                ) : null }
            </div>
            <div
                role="img"
                aria-label={ m.a11y_career_map({ department: label, count: map.stars.length, years: [ ...new Set(years) ].join('–') }) }
                className={
                    cn([
                        // `isolate`: підписи й підказка сцени мають власний z-index.
                        'relative isolate mb-5 h-72.5 overflow-hidden rounded-16 border border-white/6 bg-bg bg-[radial-gradient(110%_90%_at_50%_100%,var(--color-raised),var(--color-bg)_70%)]',
                        'md:h-100'
                    ])
                }
            >
                <Scene
                    fallback={ <CareerMapFlat map={ map } /> }
                    className="size-full"
                    still
                >
                    <LazyCareerMapScene
                        map={ map }
                        onOpen={ onOpen }
                    />
                </Scene>
            </div>
        </>
    );
}
