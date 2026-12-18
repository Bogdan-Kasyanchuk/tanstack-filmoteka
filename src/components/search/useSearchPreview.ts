import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { getLocale } from '@/paraglide/runtime';
import { searchPreviewQueryOptions } from '@/tmdb/search';

import { activeQuery } from './searchQuery';
import { SEARCH_PAUSE } from './useSearchTerm';

// Прев'ю попапа за текстом поля (D10). `useQuery`, а не `useSuspenseQuery`:
// попап живе в хедері, над яким немає межі помилки, — збій тут лише стан.
//
// - Запит діє, коли 3 символи є і в тексті, і в його затриманій копії: стерте
//   поле повертає тренди одразу, а не через паузу.
// - Кожен запит — свій запис кешу, тож стара відповідь не перетирає нову; запит,
//   що вже не потрібен, Query скасовує через `signal`.
// - `keepPreviousData` лишає попереднє прев'ю, поки вантажиться нове. Пастка:
//   вимкнений запит теж віддав би його, тому без запиту `data` немає.
export function useSearchPreview(term: string) {
    const settled = activeQuery(useDebouncedValue(term, SEARCH_PAUSE));
    const active = activeQuery(term) === null ? null : settled;
    const result = useQuery({
        ...searchPreviewQueryOptions({ query: active ?? '', adult: false, locale: getLocale() }),
        enabled: active !== null,
        placeholderData: keepPreviousData
    });
    const updating = active !== null && result.isPlaceholderData;

    // Останній запит, на який прийшла відповідь: під час оновлення показане — його,
    // інакше виділення й «See all results for …» говорили б не про ті рядки.
    const [ shown, setShown ] = useState<string | null>(null);

    if (active !== null && result.isSuccess && !updating && shown !== active) {
        setShown(active);
    }

    return {
        query: updating ? shown : active,
        data: active === null ? undefined : result.data,
        updating,
        failed: active !== null && result.isError,
        retry: () => {
            void result.refetch();
        }
    };
}
