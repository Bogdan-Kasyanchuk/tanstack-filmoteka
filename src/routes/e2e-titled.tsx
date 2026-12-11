import { createFileRoute } from '@tanstack/react-router';

import { seo } from '@/lib/seo';

export const Route = createFileRoute('/e2e-titled')({
    head: () => ({ meta: seo({ title: 'Movies' }) }),
    component: RouteComponent
});

function RouteComponent() {
    return <div>Hello e2e-titled</div>;
}
