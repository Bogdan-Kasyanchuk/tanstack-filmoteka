import type { ComponentProps } from 'react';

import MediaCard from '@/components/cards/MediaCard';
import PersonTile from '@/components/cards/PersonTile';
import ButtonLink from '@/components/ui/ButtonLink';
import CardRow from '@/components/ui/CardRow';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { CARD_ROW_SIZES, PERSON_TILE_SIZES } from '@/lib/imageSizes';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { Card, MediaCard as MediaCardData, PersonCard } from '@/tmdb/schemas/cards';

type Props = {
    // Тренди за сьогодні й за тиждень — змішані записи (`trending/all`),
    // люди за сьогодні — `trending/person/day`.
    today: Card[],
    people: Card[],
    week: Card[]
};

function isMedia(card: Card): card is MediaCardData {
    return card.media !== 'person';
}

function isPerson(card: Card): card is PersonCard {
    return card.media === 'person';
}

// Три ряди трендів головної (spec home-page «Home page content»; D8).
//
// - Люди з `trending/all` відфільтровуються тут, а не на сервері: ряди беруть
//   ті самі записи кешу, що й `/trending`, і «Show all» не робить нового
//   запиту (O6). Окрема серверна операція «тренди без людей» розщепила б кеш.
// - Ключ картки — `key` view model (`movie-550`, `tv-550`): фільм і серіал з
//   однаковим id — різні картки (баг 3.1).
// - Ряд без записів не показується разом зі своїм «Show all».
export default function TrendingRows(props: Props) {
    const today = props.today.filter(isMedia);
    const people = props.people.filter(isPerson);
    const week = props.week.filter(isMedia);

    return (
        <div
            className={
                cn([
                    CONTAINER,
                    'flex flex-col gap-10 pt-10'
                ])
            }
        >
            { today.length ? (
                <CardRow
                    title={ m.section_trending_today() }
                    items={ today }
                    variant="media"
                    render={ card => (
                        <MediaCard
                            card={ card }
                            sizes={ CARD_ROW_SIZES }
                        />
                    ) }
                    footer={ (
                        <ShowAll to="/trending">
                            { m.action_show_all_trending_today() }
                        </ShowAll>
                    ) }
                />
            ) : null }
            { people.length ? (
                <CardRow
                    title={ m.section_trending_people() }
                    items={ people }
                    variant="people"
                    render={ person => (
                        <PersonTile
                            person={ person }
                            subtitle={ person.department ? departmentLabel(person.department) : null }
                            sizes={ PERSON_TILE_SIZES }
                        />
                    ) }
                    footer={ (
                        <ShowAll
                            to="/trending"
                            search={ { type: 'person' } }
                        >
                            { m.action_show_all_trending_people() }
                        </ShowAll>
                    ) }
                />
            ) : null }
            { week.length ? (
                <CardRow
                    title={ m.section_trending_this_week() }
                    items={ week }
                    variant="media"
                    render={ card => (
                        <MediaCard
                            card={ card }
                            sizes={ CARD_ROW_SIZES }
                        />
                    ) }
                    footer={ (
                        <ShowAll
                            to="/trending"
                            search={ { time: 'week' } }
                        >
                            { m.action_show_all_trending_this_week() }
                        </ShowAll>
                    ) }
                />
            ) : null }
        </div>
    );
}

type ShowAllProps = Pick<ComponentProps<typeof ButtonLink>, 'to' | 'search' | 'children'>;

// «Show all…» під рядом (дошки Main / Mobile): `btn-line` по центру через 32,
// на mobile — на всю ширину через 20.
function ShowAll(props: ShowAllProps) {
    return (
        <div
            className={
                cn([
                    'mt-5 flex justify-center',
                    'md:mt-8'
                ])
            }
        >
            <ButtonLink
                to={ props.to }
                search={ props.search }
                variant="line"
                className="md:w-auto"
                block
            >
                { props.children }
            </ButtonLink>
        </div>
    );
}
