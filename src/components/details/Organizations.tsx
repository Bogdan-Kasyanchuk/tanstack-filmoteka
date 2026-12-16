import cn from '@/lib/cn';
import type { OrganizationRef } from '@/tmdb/schemas/details';
import type { Organization } from '@/tmdb/schemas/organization';

import DetailsSection from './DetailsSection';
import OrganizationCard from './OrganizationCard';

type Props = {
    // Якір табів: Networks чи Production companies (`sections.ts`)
    id: 'networks' | 'companies',
    title: string,
    kind: Organization[ 'kind' ],
    organizations: OrganizationRef[]
};

// Networks (TV) і Production companies (spec «Networks and production
// companies»; D7): 4 картки в ряд з gap 16 на 1440, стовпчик з gap 12 на
// mobile; між ними — 2 і 3 колонки.
export default function Organizations(props: Props) {
    return (
        <DetailsSection
            id={ props.id }
            title={ props.title }
        >
            <ul
                className={
                    cn([
                        'grid gap-3',
                        'md:grid-cols-2 md:gap-4',
                        'lg:grid-cols-3',
                        'xl:grid-cols-4'
                    ])
                }
            >
                { props.organizations.map(organization => (
                    <li key={ organization.id }>
                        <OrganizationCard
                            kind={ props.kind }
                            organization={ organization }
                        />
                    </li>
                )) }
            </ul>
        </DetailsSection>
    );
}
