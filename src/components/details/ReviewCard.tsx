import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import ExpandableText from '@/components/ui/ExpandableText';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatDateTime, formatNumber } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Review } from '@/tmdb/schemas/reviews';
import type { TextRun } from '@/tmdb/schemas/reviewText';

type Props = {
    review: Review
};

// Картка відгуку (spec «Reviews», D4; дошки Detail і MobileDetail): шапка —
// аватар 50, ім'я й @username, оцінка ★ по верху справа; текст з «Read more»
// після 6 рядків; дати бейджами.
//
// - Оцінки немає — бейджа немає, «0» не показуємо (баг 5.1).
// - Дати — `formatDateTime`: TMDB дає момент (`…T17:51:53Z`), а день беремо
//   за Києвом, як усюди, щоб сервер і браузер дали той самий рядок.
// - Текст — фрагменти з `parseReviewText`, а не HTML: виділення автора —
//   `<strong>` і `<em>`, решта — звичайні текстові вузли (баг 5.6).
export default function ReviewCard(props: Props) {
    const locale = getLocale();
    // 0 у TMDB — «без оцінки», як і null.
    const score = props.review.rating ? formatNumber(props.review.rating, locale) : null;
    const created = formatDateTime(props.review.createdAt, locale);
    const updated = formatDateTime(props.review.updatedAt, locale);

    return (
        <article className="flex min-w-0 flex-col gap-3 rounded-16 border border-white/6 bg-surface p-5">
            <header className="flex items-center gap-3">
                <Avatar
                    name={ props.review.author.name }
                    path={ props.review.author.avatarPath }
                />
                <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="text-16 font-bold wrap-anywhere">{ props.review.author.name }</h3>
                    { props.review.author.username ? (
                        <span className="text-12 font-medium wrap-anywhere text-muted">@{ props.review.author.username }</span>
                    ) : null }
                </div>
                { score ? (
                    <span
                        className={
                            cn([
                                'inline-flex h-5 shrink-0 items-center gap-0.5 self-start rounded-full bg-bg/74 px-2 text-12 leading-none font-bold text-white backdrop-blur-sm',
                                'md:h-6 md:text-14'
                            ])
                        }
                    >
                        <span className="sr-only">{ m.a11y_rating() }</span>
                        { ' ' }
                        <Star
                            className={
                                cn([
                                    'size-3',
                                    'md:size-3.5'
                                ])
                            }
                        />
                        { score }
                    </span>
                ) : null }
            </header>
            <ExpandableText
                lines={ 6 }
                className="text-14 leading-[1.6] text-text/80"
            >
                { props.review.content.map(renderRun) }
            </ExpandableText>
            { created || updated ? (
                <footer className="flex flex-wrap items-center gap-2">
                    { created ? <DateBadge>{ `${ m.field_created() } ${ created }` }</DateBadge> : null }
                    { updated ? <DateBadge>{ `${ m.field_updated() } ${ updated }` }</DateBadge> : null }
                </footer>
            ) : null }
        </article>
    );
}

// Список фрагментів не змінюється, тож індекс — надійний ключ.
function renderRun(run: TextRun, index: number) {
    const text = run.em ? <em key={ index }>{ run.text }</em> : run.text;

    return run.strong ? <strong key={ index }>{ text }</strong> : text;
}

type AvatarProps = {
    name: string,
    path: string | null
};

// Фото автора: шлях TMDB — через `TmdbImage`; абсолютна адреса (gravatar,
// схема вже прибрала зайвий слеш) — як є; інакше перша літера імені.
// Ім'я поруч, тож аватар — декор (`alt=""`).
function Avatar(props: AvatarProps) {
    return (
        <span className="flex size-12.5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-160 from-raised to-surface text-16 font-bold text-muted">
            { props.path?.startsWith('/') ? (
                <TmdbImage
                    kind="profile"
                    path={ props.path }
                    alt=""
                    sizes="50px"
                    className="size-full object-cover"
                />
            ) : props.path ? (
                <img
                    src={ props.path }
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={ 50 }
                    height={ 50 }
                    className="size-full object-cover"
                />
            ) : (
                <span aria-hidden="true">{ Array.from(props.name)[ 0 ]?.toUpperCase() }</span>
            ) }
        </span>
    );
}

type DateBadgeProps = {
    children: string
};

function DateBadge(props: DateBadgeProps) {
    return (
        <Badge
            tone="neutral"
            size="sm"
            className="md:h-6 md:text-14"
        >
            { props.children }
        </Badge>
    );
}
