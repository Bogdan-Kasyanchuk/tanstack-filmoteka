import type { ReactNode } from 'react';

import { CONTAINER } from '@/components/ui/classes';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';

// Відступ якоря секції (D5): хедер (60) уже дає `scroll-padding-top` кореня;
// від md зверху ще липкі таби (40) і 20 до заголовка. На mobile таби не
// липкі — лише 20.
export const SECTION_ANCHOR = cn([
    'scroll-mt-5',
    'md:scroll-mt-15'
]);

type Props = {
    // id секції — якір табів (`sections.ts`)
    id: string,
    title: string,
    children: ReactNode
};

// Секція сторінки деталей з h2 (Seasons, Crew, компанії, Recommendations,
// Reviews): контейнер, якір і заголовок через 20 до вмісту. Ряди-каруселі
// (`CardRow`) мають свою секцію з заголовком — їм лише обгортка з якорем.
export default function DetailsSection(props: Props) {
    const titleId = `${ props.id }-title`;

    return (
        <section
            id={ props.id }
            aria-labelledby={ titleId }
            className={ cn(CONTAINER, SECTION_ANCHOR) }
        >
            <SectionTitle
                id={ titleId }
                className="mb-5"
            >
                { props.title }
            </SectionTitle>
            { props.children }
        </section>
    );
}
