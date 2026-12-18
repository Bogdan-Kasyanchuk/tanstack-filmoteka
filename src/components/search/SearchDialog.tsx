import { useNavigate, useRouter } from '@tanstack/react-router';
import { useEffect, useEffectEvent, useId, useState } from 'react';

import CountTabs from '@/components/ui/CountTabs';
import Modal from '@/components/ui/Modal';
import { formatNumber } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { SEARCH_TYPES, type SearchCount, type SearchPreview, type SearchType } from '@/tmdb/search';

import PreviewGroups from './PreviewGroups';
import SearchField from './SearchField';
import { activeQuery } from './searchQuery';
import { SEARCH_TYPE_LABELS } from './searchTypes';
import TrendingNow from './TrendingNow';
import { useSearchPreview } from './useSearchPreview';

type Props = {
    onClose: () => void
};

// Попап пошуку (spec «Search popup»; D9; дошки SearchPopover… / MobileSearchPopover…).
// Монтується лише відкритим, тож стан завжди починається з порожнього поля.
//
// - Закриває його початок будь-якого переходу (`onBeforeNavigate`), а не зміна
//   адреси: «See all» на самій `/trending` її не змінює, а Back повернув би попап.
// - Обраний тип, за яким новий запит нічого не знайшов, поступається All. Це
//   обчислення, а не зміна стану: наступний запит може його повернути.
export default function SearchDialog(props: Props) {
    const titleId = useId();
    const formId = useId();
    const router = useRouter();
    const navigate = useNavigate();
    const [ term, setTerm ] = useState('');
    const [ selected, setSelected ] = useState<SearchType>('multi');
    const preview = useSearchPreview(term);
    const counts = preview.data?.counts;
    const type = counts && countFor(counts, selected).total === 0 ? 'multi' : selected;

    const onNavigate = useEffectEvent(() => {
        props.onClose();
    });

    useEffect(() => {
        return router.subscribe('onBeforeNavigate', () => {
            onNavigate();
        });
    }, [ router ]);

    return (
        <Modal
            size="search"
            labelledBy={ titleId }
            controls={
                <div className="min-w-0 flex-1">
                    <SearchField
                        formId={ formId }
                        value={ term }
                        type={ type }
                        hint={ activeQuery(term) === null }
                        onChange={ setTerm }
                        onSubmit={
                            () => {
                                // Текст поля, а не затриманий: Enter не чекає паузи.
                                const query = activeQuery(term);

                                if (query) {
                                    void navigate({ to: '/search', search: { query, type } });
                                }
                            }
                        }
                        onClear={
                            () => {
                                setTerm('');
                            }
                        }
                    />
                </div>
            }
            open
            onClose={ props.onClose }
        >
            <h2
                id={ titleId }
                className="sr-only"
            >
                { m.nav_search() }
            </h2>
            <p
                role="status"
                className="sr-only"
            >
                { announcement(preview) }
            </p>
            <div className="shrink-0">
                <CountTabs
                    label={ m.a11y_media_type() }
                    value={ type }
                    options={ SEARCH_TYPES.map(value => tab(value, counts)) }
                    onSelect={ setSelected }
                />
            </div>
            <div className="-mx-5 min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 pb-5">
                { preview.query === null ? <TrendingNow type={ type } /> : (
                    <PreviewGroups
                        query={ preview.query }
                        type={ type }
                        data={ preview.data }
                        updating={ preview.updating }
                        failed={ preview.failed }
                        onRetry={ preview.retry }
                    />
                ) }
            </div>
        </Modal>
    );
}

// «All» пошуку — `multi`, у лічильниках прев'ю — `all`.
function countFor(counts: SearchPreview[ 'counts' ], type: SearchType): SearchCount {
    return counts[ type === 'multi' ? 'all' : type ];
}

function tab(value: SearchType, counts: SearchPreview[ 'counts' ] | undefined) {
    const label = SEARCH_TYPE_LABELS[ value ]();

    if (!counts) {
        return { value, label };
    }

    const { total, capped } = countFor(counts, value);

    return {
        value,
        label,
        count: `${ formatNumber(total, getLocale()) }${ capped ? '+' : '' }`,
        disabled: value !== 'multi' && total === 0
    };
}

// Помилку оголошує сам `role="alert"` у списку.
function announcement(preview: ReturnType<typeof useSearchPreview>) {
    if (preview.query === null || preview.failed) {
        return null;
    }

    if (!preview.data || preview.updating) {
        return m.status_loading();
    }

    const query = preview.query;

    return preview.data.counts.all.total === 0 ? m.status_no_results_for({ query }) : m.section_search_results({ query });
}
