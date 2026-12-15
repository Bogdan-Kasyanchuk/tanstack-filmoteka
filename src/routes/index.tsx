import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import HomeHero from '@/components/home/HomeHero';
import TrendingRows from '@/components/home/TrendingRows';
import { seo } from '@/lib/seo';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { homeHeroQueryOptions, trendingQueryOptions } from '@/tmdb/lists';

// Головна (page-home, D8): hero популярних фільмів і три ряди трендів.
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова — з `getLocale()`
// у момент виклику. Ті самі опції в loader'і й компоненті — один запис кешу.
//
// Вхід трендів «сьогодні» і «цього тижня» — рівно той, що будує `/trending`
// для першої сторінки (`type: 'all'`, `page: 1`): ключ Query той самий, і
// «Show all» не робить нового запиту (O6). Людей з цих рядів прибирає
// `TrendingRows`, а не сервер — щоб не розщепити запис кешу.
function homeQueries() {
    const locale = getLocale();

    return {
        hero: homeHeroQueryOptions({ locale }),
        today: trendingQueryOptions({ type: 'all', time: 'day', page: 1, locale }),
        people: trendingQueryOptions({ type: 'person', time: 'day', page: 1, locale }),
        week: trendingQueryOptions({ type: 'all', time: 'week', page: 1, locale })
    };
}

export const Route = createFileRoute('/')({
    // Чотири запити паралельно (O7): без водоспаду і без `useQueries` + `combine`.
    loader: async ({ context }) => {
        const queries = homeQueries();

        await Promise.all([
            context.queryClient.ensureQueryData(queries.hero),
            context.queryClient.ensureQueryData(queries.today),
            context.queryClient.ensureQueryData(queries.people),
            context.queryClient.ensureQueryData(queries.week)
        ]);
    },
    // Заголовок — назва сайту від `seo()` без `title` (D11).
    head: () => ({
        meta: seo({ description: m.page_home_description() })
    }),
    component: Home
});

function Home() {
    const queries = homeQueries();
    const { data: hero } = useSuspenseQuery(queries.hero);
    const { data: today } = useSuspenseQuery(queries.today);
    const { data: people } = useSuspenseQuery(queries.people);
    const { data: week } = useSuspenseQuery(queries.week);

    return (
        <>
            <HomeHero items={ hero } />
            <TrendingRows
                today={ today.results }
                people={ people.results }
                week={ week.results }
            />
        </>
    );
}
