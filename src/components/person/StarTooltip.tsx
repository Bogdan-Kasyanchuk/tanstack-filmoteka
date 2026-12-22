import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import cn from '@/lib/cn';
import { formatScore, formatYear } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import { type Credit, creditRole } from './filmographyGroups';

type Props = {
    credit: Credit,
    // Де зірку видно зараз: частки ширини й висоти карти.
    at: { x: number, y: number },
    panelWidth: number,
    // Є після дотику: палець відкриває тайтл самою підказкою. Мишу вона
    // пропускає крізь себе — інакше закривала б сусідні зірки.
    onOpen?: () => void
};

const MAX_WIDTH = 240;
// Від центра зірки, за кільцем навколо неї.
const OFFSET = 28;
const MARGIN = 8;

const BADGE = 'md:h-6 md:text-14';

function stop(event: { stopPropagation: () => void }) {
    event.stopPropagation();
}

// Підказка зірки (3d-person-constellation, D7; дошки Person / MobilePerson).
// Точка відліку — центр зірки. Стає з того боку, де більше місця, а по висоті
// зсунута на стільки ж відсотків, на скільки зірка — від верху: тож карта її не
// обрізає.
//
// Живе в `Html` з drei, тобто в окремому корені React: контексту роутера там
// немає, тому не `<Link>`, а `onOpen`. Події далі не йдуть — інакше сцена
// порахувала б за ними промінь і повернула карту.
export default function StarTooltip(props: Props) {
    const { card } = props.credit;
    const { x, y } = props.at;
    const toRight = x <= 0.5;
    const room = (toRight ? 1 - x : x) * props.panelWidth - OFFSET - MARGIN;
    const meta = [ formatYear(card.date), creditRole(props.credit) ].filter(Boolean).join(' · ');

    return (
        <div
            role="tooltip"
            className={
                cn(
                    'absolute flex w-max flex-col gap-2 rounded-12 bg-surface/92 p-3 text-left text-text shadow-popover backdrop-blur-md',
                    props.onOpen ? 'cursor-pointer' : 'pointer-events-none'
                )
            }
            style={
                {
                    maxWidth: `${ Math.round(Math.min(MAX_WIDTH, room)) }px`,
                    transform: `translate(${ toRight ? `${ OFFSET }px` : `calc(-100% - ${ OFFSET }px)` }, ${ Math.round(-y * 100) }%)`
                }
            }
            onPointerDown={ stop }
            onClick={ event => {
                event.stopPropagation();
                props.onOpen?.();
            } }
        >
            <b className="line-clamp-2 text-14 leading-[1.3]">{ card.title }</b>
            { ' ' }
            <span className="line-clamp-2 text-12 font-medium wrap-anywhere text-muted">{ meta }</span>
            { ' ' }
            <span className="flex flex-wrap gap-2">
                <Badge
                    tone="accent"
                    size="sm"
                    className={ cn('uppercase', BADGE) }
                >
                    { card.media === 'movie' ? m.media_movie() : m.media_tv() }
                </Badge>
                { ' ' }
                <Badge
                    tone="neutral"
                    size="sm"
                    className={ BADGE }
                >
                    <Star />
                    { formatScore(card.score, getLocale()) }
                </Badge>
            </span>
        </div>
    );
}
