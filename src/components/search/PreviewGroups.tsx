import { useId } from 'react';

import { Search } from '@/components/icons';
import ButtonLink from '@/components/ui/ButtonLink';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { Card } from '@/tmdb/schemas/cards';
import type { SearchPreview, SearchType } from '@/tmdb/search';

import { LoadFailure, RowsSkeleton } from './PopupState';
import SearchRows from './SearchRows';
import { SEARCH_TYPE_LABELS } from './searchTypes';
import TrendingInstead from './TrendingInstead';

// Скільки записів групи видно в All; у табі типу — усі, що прийшли (5).
const GROUP_SIZE = 3;

type Props = {
    // запит, якому належить `data`
    query: string,
    type: SearchType,
    data: SearchPreview | undefined,
    // показане — від попереднього запиту, нове вантажиться
    updating: boolean,
    failed: boolean,
    onRetry: () => void
};

// Прев'ю попапа (spec «Search preview in the popup»; D10; дошки SearchPopover /
// MobileSearchPopoverResults). Прев'ю несе всі типи одразу, тож вибір таба
// нічого не запитує.
export default function PreviewGroups(props: Props) {
    if (props.failed) {
        return <LoadFailure onRetry={ props.onRetry } />;
    }

    if (!props.data) {
        return <RowsSkeleton />;
    }

    if (props.data.counts.all.total === 0) {
        return (
            <>
                <NoResults query={ props.query } />
                <TrendingInstead />
            </>
        );
    }

    const { groups } = props.data;
    const visible = ([ 'movie', 'tv', 'person' ] as const)
        .filter(type => (props.type === 'multi' || props.type === type) && groups[ type ].length > 0);

    return (
        <div
            aria-busy={ props.updating || undefined }
            className="flex flex-col gap-5 transition-opacity aria-busy:opacity-60"
        >
            { visible.map(type => (
                <Group
                    key={ type }
                    title={ SEARCH_TYPE_LABELS[ type ]() }
                    cards={ props.type === 'multi' ? groups[ type ].slice(0, GROUP_SIZE) : groups[ type ] }
                    query={ props.query }
                />
            )) }
            <ButtonLink
                to="/search"
                search={ { query: props.query, type: props.type } }
                variant="ghost"
                block
            >
                <span className="truncate">{ m.action_see_all_results({ query: props.query }) }</span>
            </ButtonLink>
        </div>
    );
}

type GroupProps = {
    title: string,
    cards: readonly Card[],
    query: string
};

function Group(props: GroupProps) {
    const titleId = useId();

    return (
        <section
            aria-labelledby={ titleId }
            className="flex flex-col gap-3"
        >
            <h3
                id={ titleId }
                className="text-20 font-bold text-white"
            >
                { props.title }
            </h3>
            <SearchRows
                cards={ props.cards }
                query={ props.query }
            />
        </section>
    );
}

function NoResults(props: { query: string }) {
    return (
        <div
            className={
                cn([
                    'flex flex-col items-center gap-3 px-3 pt-9 pb-8 text-center',
                    'md:px-7 md:pt-7 md:pb-10'
                ])
            }
        >
            <span className="flex size-16 items-center justify-center rounded-full bg-white/6 text-muted">
                <Search size={ 26 } />
            </span>
            <h3
                className={
                    cn([
                        'mt-1 max-w-full font-display text-24 leading-[1.05] font-extrabold wrap-anywhere',
                        'md:text-32'
                    ])
                }
            >
                { m.status_no_results_for({ query: props.query }) }
            </h3>
            <p
                className={
                    cn([
                        'max-w-100 text-14 leading-relaxed text-muted',
                        'md:text-16'
                    ])
                }
            >
                { m.status_no_results_for_description() }
            </p>
        </div>
    );
}
