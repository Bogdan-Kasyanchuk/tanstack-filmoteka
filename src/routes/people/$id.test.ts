import { isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { loadPerson } from '@/tmdb/person.server';
import type { Person } from '@/tmdb/schemas/person';

import { Route } from './$id';

// Опції роуту `/people/$id` як чисті функції (page-person, D1, D9; spec
// «Person addresses», «Person document»). Що роутер робить з ними сам (404 на
// SSR і при переході, `<title>` мовою запиту) — e2e у tests/e2e/person.spec.ts.
//
// Опції читаються через вузький тип нижче, а не через виведений тип
// `createFileRoute`, — як у src/routes/movies/$id.test.ts.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

type Meta = { title?: string, name?: string, content?: string };

type RouteOptionsUnderTest = {
    params?: {
        parse?: (raw: { id: string }) => { id: number },
        stringify?: (params: { id: number }) => { id: string }
    },
    loader?: (opts: {
        context: { queryClient: { ensureQueryData: (options: unknown) => unknown } },
        params: { id: number }
    }) => unknown,
    head?: (opts: { loaderData?: Person }) => { meta?: Meta[], links?: object[] }
};

const options = Route.options as unknown as RouteOptionsUnderTest;

function parse(id: string) {
    expect(options.params?.parse, 'params.parse is defined').toBeTypeOf('function');

    return options.params!.parse!({ id });
}

function failureOf(run: () => unknown): unknown {
    try {
        run();
    } catch (error) {
        return error;
    }

    return undefined;
}

function head(loaderData?: Person) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    return options.head!({ loaderData });
}

function keyOf(queryOptions: unknown) {
    return (queryOptions as { queryKey: unknown[] }).queryKey;
}

const fassbender = (locale: 'en' | 'uk' = 'en') => loadPerson({ id: 17288, locale });

const original = getLocale;

afterEach(() => {
    overwriteGetLocale(original);
});

describe('params', () => {
    test('a TMDB id becomes a number', () => {
        expect(parse('17288')).toEqual({ id: 17288 });
    });

    // Одна адреса на людину: без літер, нуля, знаків і ведучих нулів.
    test.each([ 'abc', '0', '-5', '1.5', '017288' ])('%j is not found', id => {
        expect(isNotFound(failureOf(() => parse(id))), 'params.parse throws notFound()').toBe(true);
    });

    test('stringify gives the id back for links', () => {
        expect(options.params?.stringify, 'params.stringify is defined').toBeTypeOf('function');
        expect(options.params!.stringify!({ id: 17288 })).toEqual({ id: '17288' });
    });
});

describe('loader', () => {
    // Проміси тест резолвить сам: поки жоден не завершився, `loader` уже мусить
    // попросити обидва. Послідовні `await` дали б лише перший виклик.
    test('asks for the person and the trending people at once and returns the person', async () => {
        overwriteGetLocale(() => 'uk');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const person = await fassbender('uk');
        const release: (() => void)[] = [];
        const ensureQueryData = vi.fn((queryOptions: unknown) => new Promise<unknown>(resolve => {
            release.push(() => {
                resolve(keyOf(queryOptions)[ 1 ] === 'person' ? person : {});
            });
        }));

        const result = options.loader!({ context: { queryClient: { ensureQueryData } }, params: { id: 17288 } });

        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        const keys = ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions));

        expect(keys).toHaveLength(2);
        expect(keys).toEqual(expect.arrayContaining([
            [ 'tmdb', 'person', { id: 17288, locale: 'uk' } ],
            [ 'tmdb', 'trending', { type: 'person', time: 'day', page: 1, locale: 'uk' } ]
        ]));

        release.forEach(resolve => {
            resolve();
        });

        expect(await result).toBe(person);
    });
});

describe('head', () => {
    test.each([
        [ 'en', 'Michael Fassbender | Filmoteka', 'Detailed information about Michael Fassbender. Photo gallery, filmography.' ],
        [ 'uk', 'Майкл Фассбендер | Фільмотека', 'Детальна інформація про Майкл Фассбендер. Фотогалерея, фільмографія.' ]
    ] as const)('%s: the title and the description', async (locale, title, description) => {
        overwriteGetLocale(() => locale);

        const meta = head(await fassbender(locale)).meta ?? [];

        expect(meta.find(tag => 'title' in tag)?.title).toBe(title);
        expect(meta.find(tag => tag.name === 'description')?.content).toBe(description);
    });

    test('the photo is preloaded from the same set the hero shows', async () => {
        overwriteGetLocale(() => 'en');

        const person = await fassbender();

        expect(head(person).links).toContainEqual(expect.objectContaining({
            rel: 'preload',
            as: 'image',
            imageSrcSet: expect.stringContaining(`/h632${ person.profilePath! }`),
            imageSizes: HERO_POSTER_SIZES,
            fetchPriority: 'high'
        }));
    });

    test('no photo — no preload', async () => {
        overwriteGetLocale(() => 'en');

        const result = head({ ...await fassbender(), profilePath: null });

        expect(result.links ?? []).toEqual([]);
    });

    // `loader` кинув notFound() — `head` усе одно викликається, без даних.
    test('without loaderData it does not throw', () => {
        expect(() => head(undefined)).not.toThrow();
    });
});
