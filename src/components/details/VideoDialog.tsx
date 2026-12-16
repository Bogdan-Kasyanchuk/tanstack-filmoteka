import { useId } from 'react';

import { ChevronLeft, ChevronRight } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import Modal from '@/components/ui/Modal';
import cn from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { videoTypeLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Video } from '@/tmdb/schemas/details';

// Бейдж модалки: 20/12 на mobile, 24/14 від md (дошки VideoModal / MobileVideoModal).
const BADGE = cn([
    'uppercase',
    'md:h-6 md:text-14'
]);

type Props = {
    videos: Video[],
    // Відкрите відео; `null` — модалка закрита. Стан — у сторінки: його ділять
    // «Watch trailer» і ряд прев'ю (D6).
    openIndex: number | null,
    onIndexChange: (index: number) => void,
    onClose: () => void
};

// Програвач відео в модалці (spec ui-kit «Video previews and player»; D6):
// ← N / M → у шапці (неактивні на краях), iframe YouTube без cookie, бейджі
// типу й дати, «Watch on YouTube», назва — h2 і ім'я діалогу. Iframe є лише
// у відкритій модалці й з `key` відео: закриття чи інше відео розмонтовує
// його, і відтворення зупиняється.
export default function VideoDialog(props: Props) {
    const titleId = useId();
    const locale = getLocale();
    const index = props.openIndex;
    const video = index === null ? undefined : props.videos[ index ];
    const total = props.videos.length;

    return (
        <Modal
            open={ video !== undefined }
            labelledBy={ titleId }
            controls={ index !== null && video ? (
                <>
                    <IconButton
                        label={ m.a11y_previous_video() }
                        shape="round"
                        disabled={ index === 0 }
                        onClick={ () => {
                            props.onIndexChange(index - 1);
                        } }
                    >
                        <ChevronLeft />
                    </IconButton>
                    <span className="w-[7ch] shrink-0 text-center text-12 font-bold whitespace-nowrap tabular-nums">
                        <span className="text-white">{ index + 1 }</span>
                        { ' ' }
                        <span className="text-dim">{ `/ ${ total }` }</span>
                    </span>
                    <IconButton
                        label={ m.a11y_next_video() }
                        shape="round"
                        disabled={ index === total - 1 }
                        onClick={ () => {
                            props.onIndexChange(index + 1);
                        } }
                    >
                        <ChevronRight />
                    </IconButton>
                </>
            ) : null }
            onClose={ props.onClose }
        >
            { video ? (
                <>
                    <div className="aspect-video overflow-hidden rounded-12 bg-black">
                        <iframe
                            key={ video.key }
                            src={ `https://www.youtube-nocookie.com/embed/${ video.key }?autoplay=1&rel=0` }
                            title={ video.name }
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            className="size-full border-0"
                            allowFullScreen
                        />
                    </div>
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                tone="accent"
                                size="sm"
                                className={ BADGE }
                            >
                                { videoTypeLabel(video.type, locale) }
                            </Badge>
                            { video.publishedAt ? (
                                <Badge
                                    tone="neutral"
                                    size="sm"
                                    className={ BADGE }
                                >
                                    { formatDateTime(video.publishedAt, locale) }
                                </Badge>
                            ) : null }
                            <a
                                href={ `https://www.youtube.com/watch?v=${ video.key }` }
                                target="_blank"
                                rel="noreferrer"
                                className={
                                    cn([
                                        'ml-auto text-12 font-bold text-lamp underline-offset-4 hover:underline',
                                        'md:text-14'
                                    ])
                                }
                            >
                                { m.action_watch_on_youtube() }
                            </a>
                        </div>
                        <h2
                            id={ titleId }
                            className={
                                cn([
                                    'text-16 leading-[1.3] font-bold wrap-anywhere',
                                    'md:text-24'
                                ])
                            }
                        >
                            { video.name }
                        </h2>
                    </div>
                </>
            ) : null }
        </Modal>
    );
}
