import { useRef } from 'react';

import TmdbImage from '@/components/ui/TmdbImage';
import { initials } from '@/lib/initials';
import type { OrganizationRef } from '@/tmdb/schemas/details';
import type { Organization } from '@/tmdb/schemas/organization';

import OrganizationPopover from './OrganizationPopover';

type Props = {
    kind: Organization[ 'kind' ],
    organization: OrganizationRef
};

// Картка мережі чи компанії (spec «Networks and production companies»; D7;
// дошки `.logo-tile`): лого 50 на світлому тлі (лого TMDB — темні на
// прозорому) або ініціали, назва з «i», країна мовою сторінки.
export default function OrganizationCard(props: Props) {
    const cardRef = useRef<HTMLDivElement>(null);
    const organization = props.organization;

    return (
        <div
            ref={ cardRef }
            className="flex h-full items-center gap-3 rounded-12 border border-white/6 bg-surface p-3"
        >
            <span className="flex size-12.5 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-text text-16 font-bold text-bg">
                { organization.logoPath ? (
                    <TmdbImage
                        kind="logo"
                        path={ organization.logoPath }
                        alt=""
                        sizes="50px"
                        className="size-full object-contain p-1.5"
                    />
                ) : <span aria-hidden="true">{ initials(organization.name) }</span> }
            </span>
            <div className="min-w-0">
                <div className="flex items-center gap-2 text-16 font-bold">
                    <span className="wrap-anywhere">{ organization.name }</span>
                    <OrganizationPopover
                        kind={ props.kind }
                        id={ organization.id }
                        name={ organization.name }
                        cardRef={ cardRef }
                    />
                </div>
                { organization.country ? (
                    <div className="text-12 font-medium text-muted">{ organization.country }</div>
                ) : null }
            </div>
        </div>
    );
}
