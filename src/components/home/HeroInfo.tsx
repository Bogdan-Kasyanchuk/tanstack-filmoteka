import { useRef } from 'react';

import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import ButtonLink from '@/components/ui/ButtonLink';
import cn from '@/lib/cn';
import { formatScore, formatYear } from '@/lib/format';
import { useFitLines } from '@/lib/hooks/useFitLines';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { HeroItem } from '@/tmdb/schemas/hero';

// Жанрів у рядку мети — до трьох (Відхилення 4: mobile-дошка обрізає до двох
// лише під ширину макета, а рядок переноситься).
const MAX_GENRES = 3;

type Props = {
    item: HeroItem,
    // Місце фільму в списку популярних, від 1.
    rank: number,
    // Чи оголошувати зміну вмісту (D5): `polite` лише після дії користувача.
    live: 'off' | 'polite'
};

// Вміст поточного фільму hero (spec home-page «Hero shows the current popular
// movie»; дошки Main / Mobile): бейджі → мета → h1 → опис → кнопки.
//
// - Live-область — лише бейджі, мета, назва й опис: кнопки поза нею, щоб
//   «More details» не зачитувалось на кожну зміну. `aria-atomic` — оголошується
//   весь фільм, а не лише змінений вузол.
// - Невідоме (рейтинг, рік, жанри, опис) не рендериться зовсім: ні «0», ні
//   порожнього місця під нього.
// - Від `md` hero має сталу висоту (рішення користувача 2026-12-15): контент
//   під ним не стрибає при зміні фільму. Не стискаються бейджі, мета, назва
//   (до трьох рядків) і кнопки; опис бере, що лишилось, — ланцюжок `min-h-0`
//   до його обгортки, а `fit-lines` обрізає його по цілих рядках — чистий
//   CSS, працює й без JS. «…» в кінці дописує `useFitLines` після гідратації.
// - На mobile опис — не більше п'яти рядків (`fit-lines-max-5`, рішення
//   користувача 2026-12-16): висота hero там — за вмістом, обгортка не
//   стискається, `100%` у `fit-lines` не визначене, і лишається сама межа.
//   Від `md` межі немає (`md:fit-lines-max-none`) — рядків, скільки влазить.
// - Під текстом — кільце, що приймає жести (3d-home-poster-ring, D7). Вказівник
//   беруть лише самі тексти й кнопки (`pointer-events-auto`), а обгортки його
//   пропускають; `w-fit` — щоб порожній кінець рядка не закривав кільце.
export default function HeroInfo(props: Props) {
    const overview = useRef<HTMLParagraphElement>(null);
    const locale = getLocale();
    const score = formatScore(props.item.score, locale);
    const year = formatYear(props.item.date);
    const genres = props.item.genres.slice(0, MAX_GENRES).join(', ');
    const meta = [
        score ? (
            <span
                key="score"
                className="inline-flex items-center gap-1"
            >
                <span className="sr-only">{ m.a11y_rating() }</span>
                { ' ' }
                <Star
                    className={
                        cn([
                            'size-3 text-white',
                            'md:size-3.5'
                        ])
                    }
                />
                <span className="font-bold text-white">{ score }</span>
            </span>
        ) : null,
        year ? <span key="year">{ year }</span> : null,
        genres ? <span key="genres">{ genres }</span> : null
    ].filter(part => part !== null);

    useFitLines(overview, props.item.overview ?? '');

    return (
        <div
            className={
                cn([
                    'flex flex-col gap-5',
                    'md:min-h-0'
                ])
            }
        >
            <div
                aria-live={ props.live }
                aria-atomic="true"
                className={
                    cn([
                        'flex flex-col gap-5',
                        'md:min-h-0'
                    ])
                }
            >
                <div
                    className={
                        cn([
                            'flex flex-col gap-3',
                            'md:shrink-0'
                        ])
                    }
                >
                    <div className="pointer-events-auto flex w-fit flex-wrap items-center gap-2">
                        <Badge
                            tone="accent"
                            size="sm"
                            className="md:h-6 md:text-14"
                        >
                            { m.label_popular_rank({ rank: props.rank }) }
                        </Badge>
                        { props.item.adult ? (
                            <Badge
                                tone="adult"
                                size="sm"
                                className="md:h-6 md:text-14"
                            >
                                18+
                            </Badge>
                        ) : null }
                    </div>
                    { meta.length ? (
                        <p
                            className={
                                cn([
                                    'pointer-events-auto flex w-fit flex-wrap items-center gap-1 text-12 font-semibold text-text/85',
                                    'md:text-14'
                                ])
                            }
                        >
                            { meta.flatMap((part, index) => (index === 0 ? [ part ] : [
                                <span
                                    key={ `dot-${ index }` }
                                    aria-hidden="true"
                                    className="text-dim"
                                >
                                    •
                                </span>,
                                part
                            ])) }
                        </p>
                    ) : null }
                </div>
                <div
                    className={
                        cn([
                            'flex flex-col gap-3',
                            'md:min-h-0'
                        ])
                    }
                >
                    <h1
                        className={
                            cn([
                                'pointer-events-auto font-display text-48 leading-[0.9] font-extrabold wrap-break-word uppercase',
                                'md:line-clamp-3 md:w-fit md:max-w-190 md:shrink-0 md:hero-title'
                            ])
                        }
                    >
                        { props.item.title }
                    </h1>
                    { props.item.overview ? (
                        <div className="md:min-h-0">
                            <p
                                ref={ overview }
                                className={
                                    cn([
                                        'pointer-events-auto text-14 leading-[1.6] text-text/80 fit-lines fit-lines-max-5',
                                        'md:max-w-130 md:text-16 md:fit-lines-max-none'
                                    ])
                                }
                            >
                                { props.item.overview }
                            </p>
                        </div>
                    ) : null }
                </div>
            </div>
            <div
                className={
                    cn([
                        'flex flex-wrap items-center gap-3 *:pointer-events-auto',
                        'md:shrink-0'
                    ])
                }
            >
                <ButtonLink
                    to="/movies/$id"
                    params={ { id: props.item.id } }
                    className={
                        cn([
                            'flex-1',
                            'md:flex-none'
                        ])
                    }
                >
                    { m.action_more_details() }
                </ButtonLink>
                <ButtonLink
                    to="/movies"
                    search={ { type: 'popular' } }
                    variant="ghost"
                    className={
                        cn([
                            'flex-1',
                            'md:flex-none'
                        ])
                    }
                >
                    { m.action_all_popular() }
                </ButtonLink>
            </div>
        </div>
    );
}
