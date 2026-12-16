import { CONTAINER } from '@/components/ui/classes';
import ExpandableText from '@/components/ui/ExpandableText';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { MediaDetails } from '@/tmdb/schemas/media';

import { detailsFacts } from './detailsFacts';
import Facts from './Facts';

type Props = {
    details: MediaDetails
};

// Overview і факти (spec «Overview and facts»; дошки Detail / MobileDetail).
// Desktop — ряд з проміжком 100: опис до 680 (≈70 знаків), факти забирають
// решту й переносяться під опис, коли місця менше за 380. Mobile — стовпчик
// через 20. Опис обрізано до 5 рядків, від md — до 9 (ui-kit «Expandable
// text»). Немає опису — лише факти; немає й фактів — секції немає.
export default function Overview(props: Props) {
    const facts = detailsFacts(props.details, getLocale());

    if (!props.details.overview && facts.length === 0) {
        return null;
    }

    return (
        <section
            className={
                cn([
                    CONTAINER,
                    'mt-5 flex flex-wrap gap-5',
                    'md:gap-x-25'
                ])
            }
        >
            { props.details.overview ? (
                <div className="max-w-170 min-w-0 flex-[999_1_560px]">
                    <SectionTitle className="mb-3">{ m.section_overview() }</SectionTitle>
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
                        { props.details.overview }
                    </ExpandableText>
                </div>
            ) : null }
            <Facts
                facts={ facts }
                className="flex-[1_1_380px]"
            />
        </section>
    );
}
