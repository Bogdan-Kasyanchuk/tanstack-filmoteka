import { useSuspenseQuery } from '@tanstack/react-query';

import TextWithFacts from '@/components/details/TextWithFacts';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import Filmography from './Filmography';
import { personFacts } from './personFacts';
import PersonHero from './PersonHero';
import { personQueries } from './personQueries';
import PhotoGallery from './PhotoGallery';
import TrendingPeople from './TrendingPeople';

type Props = {
    id: number
};

// Сторінка людини (spec «Person page content»; page-person). Порядок частин —
// зі spec; частина без даних не рендериться. Дані — з кешу, який наповнив
// `loader`. Стан секцій (розгорнуті відділи, кільце) скидає `key` у роуті.
export default function PersonPage(props: Props) {
    const queries = personQueries(props.id);
    const { data: person } = useSuspenseQuery(queries.person);
    const { data: trending } = useSuspenseQuery(queries.trending);

    return (
        <>
            <PersonHero person={ person } />
            <TextWithFacts
                title={ m.section_biography() }
                text={ person.biography }
                facts={ personFacts(person, getLocale()) }
            />
            <div className="flex flex-col gap-10 pt-10">
                <Filmography person={ person } />
                <PhotoGallery
                    photos={ person.photos }
                    name={ person.name }
                />
                <TrendingPeople cards={ trending.results } />
            </div>
        </>
    );
}
