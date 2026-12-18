import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';

import SearchParamTabs from '@/components/ui/SearchParamTabs';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import { SEARCH_TYPES } from '@/tmdb/search';

import AdultSwitch from './AdultSwitch';
import SearchField from './SearchField';
import { isTooShort } from './searchQuery';
import { SEARCH_TYPE_LABELS, type SearchState } from './searchTypes';
import { useSearchTerm } from './useSearchTerm';

type Props = Omit<SearchState, 'page'>;

// Поле, тип і Adult сторінки пошуку (D4–D7; дошки Search / MobileSearch): на
// desktop — ряд з переносом (40 / 20), на mobile — стовпчик.
//
// Набір замінює запис історії (`replace`), тож Back веде туди, звідки прийшли, а
// не через кожну паузу (баг 2.2). `prev` береться в момент навігації: тип,
// обраний під час паузи, не губиться (баг 2.6).
export default function SearchControls(props: Props) {
    const formId = useId();
    const navigate = useNavigate({ from: '/search' });
    const { term, setTerm, flush, clear } = useSearchTerm({
        query: props.query,
        commit: query => {
            void navigate({
                to: '/search',
                search: prev => ({ ...prev, query, page: undefined }),
                replace: true,
                resetScroll: false
            });
        }
    });

    return (
        <div
            className={
                cn([
                    'mt-5 flex flex-col gap-5',
                    'md:flex-row md:flex-wrap md:items-center md:gap-x-10'
                ])
            }
        >
            <div
                className={
                    cn([
                        'min-w-0',
                        'md:grow md:basis-182'
                    ])
                }
            >
                <SearchField
                    formId={ formId }
                    value={ term }
                    type={ props.type }
                    hint={ isTooShort(term) }
                    onChange={ setTerm }
                    onSubmit={ flush }
                    onClear={ clear }
                    onBlur={ flush }
                />
            </div>
            <div
                className={
                    cn([
                        'flex min-w-0 flex-col gap-2',
                        'md:flex-row md:flex-wrap md:items-center md:gap-4'
                    ])
                }
            >
                <SearchParamTabs
                    label={ m.a11y_media_type() }
                    param="type"
                    value={ props.type }
                    options={ SEARCH_TYPES.map(type => ({ value: type, label: SEARCH_TYPE_LABELS[ type ]() })) }
                />
                <AdultSwitch
                    adult={ props.adult }
                    formId={ formId }
                />
            </div>
        </div>
    );
}
