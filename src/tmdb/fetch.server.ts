import { notFound } from '@tanstack/react-router';
import { z } from 'zod';

import { env } from '@/env.server';
import { type Locale, tmdbLanguage } from '@/lib/locale';

// Єдиний вихід застосунку в TMDB (design.md, D3). Лише сервер: суфікс
// `.server.ts` не пускає модуль — а з ним і ключ — у клієнтський бандл.

export const TMDB_TIMEOUT_MS = 8000;

// Повідомлення — лише статус і шлях без query string: у query живе `api_key`.
// На клієнт клас не доїжджає (серіалізується як звичайний Error), тому
// статус дублюється в тексті повідомлення (design.md, D8).
export class TmdbError extends Error {
    readonly status: number;
    readonly path: string;

    constructor(status: number, path: string) {
        super(`TMDB ${ status } ${ path }`);
        this.name = 'TmdbError';
        this.status = status;
        this.path = path;
    }
}

type Params = Record<string, string | number | boolean | undefined>;

type Options<TSchema extends z.ZodType> = {
    schema: TSchema,
    // Без мови TMDB відповідає англійською; відгуки, наприклад, завжди en.
    locale?: Locale,
    params?: Params,
    // Лише для тестів: справжній таймаут — TMDB_TIMEOUT_MS.
    timeoutMs?: number
};

export async function fetchTmdb<TSchema extends z.ZodType>(
    path: string,
    options: Options<TSchema>
): Promise<z.output<TSchema>> {
    const url = new URL(`${ env.TMDB_API_URL }/${ path }`);

    url.searchParams.set('api_key', env.TMDB_API_KEY);

    if (options.locale) {
        url.searchParams.set('language', tmdbLanguage(options.locale));
    }

    for (const [ name, value ] of Object.entries(options.params ?? {})) {
        if (value !== undefined) {
            url.searchParams.set(name, String(value));
        }
    }

    let response: Response;
    let body: unknown;

    // Таймаут покриває і з'єднання, і читання тіла, тому обидва в одному try.
    try {
        response = await fetch(url, { signal: AbortSignal.timeout(options.timeoutMs ?? TMDB_TIMEOUT_MS) });

        if (response.ok) {
            body = await response.json();
        } else {
            await response.body?.cancel();
        }
    } catch (error) {
        // Оригінальну помилку не прокидаємо навіть як `cause`: undici кладе
        // туди деталі запиту, а URL запиту містить ключ.
        throw new TmdbError(isTimeout(error) ? 504 : 502, path);
    }

    if (response.status === 404) {
        throw notFound();
    }

    if (!response.ok) {
        throw new TmdbError(response.status, path);
    }

    const result = options.schema.safeParse(body);

    // Неповний об'єкт гірший за сторінку помилки: тихий `undefined` всередині
    // view model вистрілив би далеко від причини.
    if (!result.success) {
        // eslint-disable-next-line no-console -- лог сервера, єдине місце, де видно, яке поле змінив TMDB
        console.error(`TMDB response of unexpected shape: ${ path }\n${ z.prettifyError(result.error) }`);

        throw new TmdbError(502, path);
    }

    return result.data;
}

// Мови відео й картинок у `include_*_language`: мова сторінки, англійська
// і «без мови» (як у старому проекті, design.md, D6). Без цього TMDB фільтрує
// їх за `language` — в uk кадрів епізоду стає нуль.
export function mediaLanguages(locale: Locale) {
    return locale === 'uk' ? 'uk,en,null' : 'en,null';
}

function isTimeout(error: unknown) {
    return error instanceof Error && error.name === 'TimeoutError';
}
