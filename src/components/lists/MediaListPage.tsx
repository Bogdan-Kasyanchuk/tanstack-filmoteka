import CardGrid from '@/components/cards/CardGrid';
import { FIRST_ROW } from '@/components/cards/grid';
import MediaCard from '@/components/cards/MediaCard';
import SearchParamTabs from '@/components/ui/SearchParamTabs';
import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import type { MediaCard as MediaCardData, Page } from '@/tmdb/schemas/cards';

import ListLayout from './ListLayout';
import { MEDIA_LISTS, type MediaListConfig, type MediaListMedia, type MediaListType } from './mediaLists';

// Сторінка медіа-списку (page-lists, D6; O9): один вигляд на Movies і
// TV Shows, різниця — у конфігу `MEDIA_LISTS[media]`. Роут дає валідований
// search (`type`, `page`) і дані з `useSuspenseQuery`.

type Props<TMedia extends MediaListMedia> = {
    media: TMedia,
    type: MediaListType<TMedia>,
    page: number,
    data: Page<MediaCardData>
};

export default function MediaListPage<TMedia extends MediaListMedia>(props: Props<TMedia>) {
    // Ширше `string` для типів: вигляд не розрізняє Movie і TV, а точність
    // `type` вже перевірив роут.
    const config: MediaListConfig<string> = MEDIA_LISTS[ props.media ];
    const current = config.lists[ props.type ];

    return (
        <ListLayout
            section={ config.title() }
            description={ current?.description() ?? '' }
            filters={
                <SearchParamTabs
                    label={ config.filtersLabel() }
                    param="type"
                    value={ props.type }
                    options={ config.types.map(type => ({ value: type, label: config.lists[ type ]?.label() ?? type })) }
                />
            }
            page={ props.page }
            totalPages={ props.data.totalPages }
        >
            <CardGrid
                items={ props.data.results }
                render={ (card, index) => (
                    <MediaCard
                        card={ card }
                        sizes={ CARD_GRID_SIZES }
                        priority={ index < FIRST_ROW }
                    />
                ) }
                testId="media-list"
            />
        </ListLayout>
    );
}
