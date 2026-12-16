import CardRow from '@/components/ui/CardRow';
import { CONTAINER } from '@/components/ui/classes';
import VideoPreview from '@/components/ui/VideoPreview';
import cn from '@/lib/cn';
import { VIDEO_ROW_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Video } from '@/tmdb/schemas/details';

import { SECTION_ANCHOR } from './DetailsSection';

type Props = {
    videos: Video[],
    // Відкрити відео в модалці сторінки (`VideoDialog`)
    onOpen: (index: number) => void
};

// Videos (spec ui-kit «Video previews and player»; D6): ряд прев'ю — 4 на
// desktop, 270 на mobile. Без JS прев'ю — посилання на YouTube.
export default function Videos(props: Props) {
    return (
        <div
            id="videos"
            className={ cn(CONTAINER, SECTION_ANCHOR) }
        >
            <CardRow
                title={ m.section_videos() }
                items={ props.videos }
                variant="videos"
                render={ (video, index) => (
                    <VideoPreview
                        video={ video }
                        sizes={ VIDEO_ROW_SIZES }
                        onOpen={ () => {
                            props.onOpen(index);
                        } }
                    />
                ) }
            />
        </div>
    );
}
