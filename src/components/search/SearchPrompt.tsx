import { m } from '@/paraglide/messages';

import SearchNotice from './SearchNotice';

// Сторінка без запиту, що діє (spec «Search page without a query»; баг 2.3).
export default function SearchPrompt() {
    return (
        <SearchNotice
            title={ m.status_search_start() }
            description={ m.status_search_start_description() }
        />
    );
}
