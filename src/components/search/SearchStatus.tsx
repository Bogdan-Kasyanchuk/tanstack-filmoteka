import { listTitle } from '@/lib/listTitle';
import { m } from '@/paraglide/messages';

import { SEARCH_TYPE_LABELS, type SearchState } from './searchTypes';

type Props = {
    // Показані результати; `null` — їх немає (порожня сторінка, ще вантажиться).
    search: SearchState | null,
    empty: boolean
};

// Оголошення результатів для допоміжних технологій (spec «Search page content»).
// Стоїть у каркасі сторінки, а не поруч із сіткою: регіон, що з'явився разом зі
// своїм текстом, зазвичай не оголошують. Текст називає і фільтри — інакше їхня
// зміна лишила б його тим самим.
export default function SearchStatus(props: Props) {
    return (
        <p
            role="status"
            className="sr-only"
        >
            { props.search ? announcement(props.search, props.empty) : null }
        </p>
    );
}

function announcement(search: SearchState, empty: boolean) {
    const filters = [
        ...search.type === 'multi' ? [] : [ SEARCH_TYPE_LABELS[ search.type ]() ],
        ...search.adult ? [ m.filter_adult() ] : []
    ];
    const title = listTitle(m.section_search_results({ query: search.query }), filters, search.page);

    return empty ? `${ title }. ${ m.status_nothing_found() }` : title;
}
