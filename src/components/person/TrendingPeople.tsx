import PersonTile from '@/components/cards/PersonTile';
import ButtonLink from '@/components/ui/ButtonLink';
import CardRow from '@/components/ui/CardRow';
import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { PERSON_TILE_SIZES } from '@/lib/imageSizes';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { Card, PersonCard } from '@/tmdb/schemas/cards';

type Props = {
    // Тренди дня (`personQueries(id).trending`) — ті самі, що на `/trending?type=person`.
    cards: Card[]
};

function isPerson(card: Card): card is PersonCard {
    return card.media === 'person';
}

// Trending today під сторінкою людини (spec «Trending people on the person
// page»; page-person, D7): плитки як у ряду «Trending people» головної, під
// ними — посилання на повний список, який бере той самий запис кешу (O6).
export default function TrendingPeople(props: Props) {
    const people = props.cards.filter(isPerson);

    if (people.length === 0) {
        return null;
    }

    return (
        <div className={ CONTAINER }>
            <CardRow
                title={ m.section_trending_today() }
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
                    <div
                        className={
                            cn([
                                'mt-5 flex justify-center',
                                'md:mt-8'
                            ])
                        }
                    >
                        <ButtonLink
                            to="/trending"
                            search={ { type: 'person' } }
                            variant="line"
                            className="md:w-auto"
                            block
                        >
                            { m.action_all_trending_people_today() }
                        </ButtonLink>
                    </div>
                ) }
            />
        </div>
    );
}
