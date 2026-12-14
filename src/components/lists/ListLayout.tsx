import type { ReactNode } from 'react';

import { CONTAINER } from '@/components/ui/classes';
import PageHeading from '@/components/ui/PageHeading';
import Pagination from '@/components/ui/Pagination';
import cn from '@/lib/cn';

// Каркас сторінки списку (page-lists, D6; дошки Movies, TVShows, People,
// Trending і їхні Mobile-): крихти «Home / <розділ>» → h1 → підзаголовок →
// 20 → фільтри → 20 → сітка → 32 / 20 → пагінація. Відступ до пагінації —
// у самій `Pagination`: без пагінації (одна сторінка) немає й відступу.
//
// Фільтри — групи `SearchParamTabs`: на mobile кожна — окремий рядок
// (gap 8), від `md` — в ряд з переносом (gap 16).

type Props = {
    // крихта й h1
    section: string,
    // підзаголовок — той самий текст, що й опис документа в `head()`
    description: string,
    filters?: ReactNode,
    page: number,
    totalPages: number,
    // сітка карток
    children: ReactNode
};

export default function ListLayout(props: Props) {
    return (
        <div className={ CONTAINER }>
            <PageHeading
                crumbs={ [ { label: props.section } ] }
                title={ props.section }
                description={ props.description }
            />

            { props.filters ? (
                <div
                    className={
                        cn([
                            'mt-5 flex flex-col gap-2',
                            'md:flex-row md:flex-wrap md:items-center md:gap-4'
                        ])
                    }
                >
                    { props.filters }
                </div>
            ) : null }

            <div className="mt-5">{ props.children }</div>

            <Pagination
                page={ props.page }
                totalPages={ props.totalPages }
            />
        </div>
    );
}
