import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { MediaDetails } from '@/tmdb/schemas/media';

import { detailsFacts } from './detailsFacts';
import TextWithFacts from './TextWithFacts';

type Props = {
    details: MediaDetails
};

// Overview і факти тайтлу (spec «Overview and facts»); розклад — спільний з
// біографією людини, `TextWithFacts`.
export default function Overview(props: Props) {
    return (
        <TextWithFacts
            title={ m.section_overview() }
            text={ props.details.overview }
            facts={ detailsFacts(props.details, getLocale()) }
        />
    );
}
