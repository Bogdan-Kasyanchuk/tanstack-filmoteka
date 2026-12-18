import { CONTAINER } from '@/components/ui/classes';
import ExpandableText from '@/components/ui/ExpandableText';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';

import type { Fact } from './detailsFacts';
import Facts from './Facts';

type Props = {
    title: string,
    text: string | null,
    facts: readonly Fact[]
};

// Текст і факти поруч (page-person, D3): Overview тайтлу й Biography людини
// (дошки Detail / MobileDetail, Person / MobilePerson).
// Desktop — ряд з проміжком 100: текст до 680 (≈70 знаків), факти забирають
// решту й переносяться під текст, коли місця менше за 380. Mobile — стовпчик
// через 20. Панель фактів — за своїм вмістом (`items-start`): розгорнутий текст її
// не розтягує (рішення користувача 2026-12-18). Текст обрізано до 5 рядків, від md — до 9 (ui-kit «Expandable
// text»). Немає тексту — лише факти; немає й фактів — секції немає.
export default function TextWithFacts(props: Props) {
    if (!props.text && props.facts.length === 0) {
        return null;
    }

    return (
        <section
            className={
                cn([
                    CONTAINER,
                    'mt-5 flex flex-wrap items-start gap-5',
                    'md:gap-x-25'
                ])
            }
        >
            { props.text ? (
                <div className="max-w-170 min-w-0 flex-[999_1_560px]">
                    <SectionTitle className="mb-3">{ props.title }</SectionTitle>
                    <ExpandableText
                        lines={ 5 }
                        mdLines={ 9 }
                        className={
                            cn([
                                'text-14 leading-[1.6] text-text/80',
                                'md:text-16'
                            ])
                        }
                    >
                        { props.text }
                    </ExpandableText>
                </div>
            ) : null }
            <Facts
                facts={ props.facts }
                className="flex-[1_1_380px]"
            />
        </section>
    );
}
