import { SearchParamError, isNotFound } from '@tanstack/react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import type { Episode, Season } from '@/tmdb/schemas/tv';
import type { EpisodeInput, SeasonInput } from '@/tmdb/tv';
import { loadEpisode, loadSeason } from '@/tmdb/tv.server';

import { Route } from './$id_.season.$season';

// Червоні тести 👤-задачі 4.2 (page-season-episode-modal, D1, D11, D14; spec
// «Season addresses», «Season page not found», «Season document»): опції роуту
// `/tv-shows/$id_/season/$season` як чисті функції. Що роутер робить з ними сам
// (404 на SSR і при переході, `<title>` за модалкою) — e2e у
// tests/e2e/season.spec.ts.
//
// Опції читаються через вузький тип нижче, а не через виведений тип
// `createFileRoute`: тест мусить компілюватися й до того, як роут їх отримає.

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

type Search = { episode?: number };

type Params = { id: number, season: number };

type LoaderData = { season: Season, episode: Episode | null };

type Meta = { title?: string, name?: string, content?: string };

type Link = { rel?: string, as?: string, imageSrcSet?: string, imageSizes?: string, fetchPriority?: string };

type QueryClientUnderTest = { ensureQueryData: (options: unknown) => unknown };

type RouteOptionsUnderTest = {
    params?: {
        parse?: (raw: { id: string, season: string }) => Params
    },
    validateSearch?: unknown,
    onError?: (error: unknown) => void,
    loaderDeps?: (opts: { search: Search }) => unknown,
    loader?: (opts: { context: { queryClient: QueryClientUnderTest }, params: Params, deps: Search }) => unknown,
    head?: (opts: { loaderData?: LoaderData, params: Params, match: { search: Search } }) => { meta?: Meta[], links?: Link[] }
};

const options = Route.options as unknown as RouteOptionsUnderTest;

// Так само, як роутер (router-core, `validateSearch` у router.js): zod-схема
// — Standard Schema; помилка валідації — `SearchParamError`.
function validate(input: Record<string, unknown>) {
    const schema = options.validateSearch as {
        '~standard'?: { validate: (value: unknown) => { value?: unknown, issues?: unknown } }
    } | undefined;

    expect(schema?.[ '~standard' ], 'validateSearch is a zod schema').toBeDefined();

    const result = schema![ '~standard' ]!.validate(input);

    if (result.issues) {
        throw new SearchParamError('invalid search');
    }

    return result.value;
}

async function failureOf(run: () => unknown): Promise<unknown> {
    try {
        await run();
    } catch (error) {
        return error;
    }

    return undefined;
}

const seasonOne = { id: 1396, season: 1 } as const;

const keyOf = (queryOptions: unknown) => (queryOptions as { queryKey: unknown[] }).queryKey;

// Підставний `ensureQueryData`: за ключем кличе `loadSeason` / `loadEpisode` на
// MSW з тим самим входом, що в ключі. Server fn у Vitest не працюють, тож дані —
// з `load*` (як у `movies/$id.test.ts`); 404 TMDB дає справжній `notFound()`.
function loadByKey(queryOptions: unknown): Promise<unknown> {
    const [ , operation, input ] = keyOf(queryOptions);

    return operation === 'season' ? loadSeason(input as SeasonInput) : loadEpisode(input as EpisodeInput);
}

function queryClient() {
    return { ensureQueryData: vi.fn(loadByKey) };
}

async function loaderData(locale: 'en' | 'uk', episode?: number): Promise<LoaderData> {
    return {
        season: await loadSeason({ ...seasonOne, locale }),
        episode: episode === undefined ? null : await loadEpisode({ ...seasonOne, episode, locale })
    };
}

function head(data: LoaderData | undefined, episode?: number) {
    expect(options.head, 'head is defined').toBeTypeOf('function');

    const search = episode === undefined ? {} : { episode };
    const result = options.head!({ loaderData: data, params: seasonOne, match: { search } });
    const meta = result.meta ?? [];

    return {
        title: meta.find(tag => 'title' in tag)?.title,
        description: meta.find(tag => tag.name === 'description')?.content,
        links: result.links ?? []
    };
}

describe('params', () => {
    // Заглушка вже це вміє; тест — щоб не загубилося.
    test('id and season become numbers; season 0 is Specials; 01 is not found', async () => {
        expect(options.params?.parse, 'params.parse is defined').toBeTypeOf('function');
        expect(options.params!.parse!({ id: '1396', season: '1' })).toEqual(seasonOne);
        expect(options.params!.parse!({ id: '1396', season: '0' })).toEqual({ id: 1396, season: 0 });
        expect(isNotFound(await failureOf(() => options.params!.parse!({ id: '1396', season: '01' })))).toBe(true);
        expect(isNotFound(await failureOf(() => options.params!.parse!({ id: 'abc', season: '1' })))).toBe(true);
    });
});

describe('validateSearch', () => {
    // Модалка — лише коли `episode` в адресі; значення за замовчуванням немає.
    test('no episode — no modal', () => {
        expect(validate({})).toEqual({});
    });

    test('an episode number passes', () => {
        expect(validate({ episode: 2 })).toEqual({ episode: 2 });
    });

    // Роутер розбирає `?episode=2` у число, `?episode=abc` лишає рядком.
    test.each([
        [ 'episode is not a number', { episode: 'abc' } ],
        [ 'episode 0', { episode: 0 } ],
        [ 'a fractional episode', { episode: 1.5 } ],
        [ 'a negative episode', { episode: -1 } ]
    ])('%s is rejected', (_, input) => {
        expect(() => validate(input)).toThrow(SearchParamError);
    });

    test('an unknown key is dropped', () => {
        expect(validate({ page: 2 })).toEqual({});
    });
});

describe('onError', () => {
    test('an invalid search is not found', async () => {
        expect(options.onError, 'onError is defined').toBeTypeOf('function');
        expect(isNotFound(await failureOf(() => options.onError!(new SearchParamError('invalid search')))), 'onError throws notFound()').toBe(true);
    });
});

describe('loaderDeps', () => {
    // Без `loaderDeps` зміна `?episode` не перезапустила б `loader`.
    test('exactly what the loader reads: episode', () => {
        expect(options.loaderDeps, 'loaderDeps is defined').toBeTypeOf('function');
        expect(options.loaderDeps!({ search: { episode: 3 } })).toEqual({ episode: 3 });
        expect(options.loaderDeps!({ search: {} })).toEqual({ episode: undefined });
    });
});

describe('loader', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('without an episode asks for the season only', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const client = queryClient();

        await options.loader!({ context: { queryClient: client }, params: seasonOne, deps: {} });

        expect(client.ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual([
            [ 'tmdb', 'season', { id: 1396, season: 1, locale: 'en' } ]
        ]);
    });

    // D1: сезон і епізод — разом. Проміси тест відпускає сам: поки жоден не
    // завершився, `loader` уже мусить попросити обидва. Послідовні `await`
    // дали б тут лише перший виклик.
    test('with an episode asks for the season and the episode at once', async () => {
        overwriteGetLocale(() => 'uk');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const release: (() => void)[] = [];
        const ensureQueryData = vi.fn((queryOptions: unknown) => new Promise(resolve => {
            release.push(() => {
                resolve(loadByKey(queryOptions));
            });
        }));

        const result = options.loader!({ context: { queryClient: { ensureQueryData } }, params: seasonOne, deps: { episode: 2 } });

        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        expect(ensureQueryData.mock.calls.map(([ queryOptions ]) => keyOf(queryOptions))).toEqual(expect.arrayContaining([
            [ 'tmdb', 'season', { id: 1396, season: 1, locale: 'uk' } ],
            [ 'tmdb', 'episode', { id: 1396, season: 1, episode: 2, locale: 'uk' } ]
        ]));

        release.forEach(resolve => {
            resolve();
        });

        await result;
    });

    // `head` бере з `loaderData` назви сезону й епізоду.
    test('returns the season and the episode', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const withEpisode = await options.loader!({ context: { queryClient: queryClient() }, params: seasonOne, deps: { episode: 1 } }) as LoaderData;
        const withoutEpisode = await options.loader!({ context: { queryClient: queryClient() }, params: seasonOne, deps: {} }) as LoaderData;

        expect(withEpisode.season).toMatchObject({ seasonNumber: 1, show: { title: 'Breaking Bad' } });
        expect(withEpisode.episode).toMatchObject({ number: 1, name: 'Pilot' });
        expect(withoutEpisode).toMatchObject({ season: { seasonNumber: 1 }, episode: null });
    });

    // spec «Episode beyond the season»: 404 дає сам запит епізоду.
    test('an episode the season does not have is not found', async () => {
        overwriteGetLocale(() => 'en');
        expect(options.loader, 'loader is defined').toBeTypeOf('function');

        const failure = await failureOf(() => options.loader!({ context: { queryClient: queryClient() }, params: seasonOne, deps: { episode: 99 } }));

        expect(isNotFound(failure), 'loader throws notFound()').toBe(true);
    });
});

describe('head', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('the season: title, description and the poster preload', async () => {
        overwriteGetLocale(() => 'en');

        const data = await loaderData('en');
        const result = head(data);

        expect(result.title).toBe('Breaking Bad: Season 1 | Filmoteka');
        expect(result.description).toBe('Detailed information about the season 1 of the tv show Breaking Bad. Its overview, episodes.');
        expect(result.links).toContainEqual(expect.objectContaining({
            rel: 'preload',
            as: 'image',
            imageSrcSet: expect.stringContaining(data.season.posterPath!),
            imageSizes: HERO_POSTER_SIZES,
            fetchPriority: 'high'
        }));
    });

    test('with an open episode the title starts with its name', async () => {
        overwriteGetLocale(() => 'en');

        expect(head(await loaderData('en', 1), 1).title).toBe('Pilot — Breaking Bad: Season 1 | Filmoteka');
    });

    test('in Ukrainian', async () => {
        overwriteGetLocale(() => 'uk');

        const result = head(await loaderData('uk'));

        expect(result.title).toBe('Пуститися берега: Сезон 1 | Фільмотека');
        expect(result.description).toBe('Детальна інформація про сезон 1 телешоу Пуститися берега. Його огляд, епізоди.');
    });

    test('no season name — the season label', async () => {
        overwriteGetLocale(() => 'en');

        const data = await loaderData('en');

        expect(head({ ...data, season: { ...data.season, name: '' } }).title).toBe('Breaking Bad: Season 1 | Filmoteka');
    });

    test('no poster — no preload', async () => {
        overwriteGetLocale(() => 'en');

        const data = await loaderData('en');

        expect(head({ ...data, season: { ...data.season, posterPath: null } }).links).not.toContainEqual(expect.objectContaining({ rel: 'preload' }));
    });

    // `loader` кинув notFound() — `head` усе одно викликається, без даних.
    test('without loaderData it gives nothing and does not throw', () => {
        expect(options.head, 'head is defined').toBeTypeOf('function');
        expect(options.head!({ loaderData: undefined, params: seasonOne, match: { search: {} } })).toEqual({});
    });
});
