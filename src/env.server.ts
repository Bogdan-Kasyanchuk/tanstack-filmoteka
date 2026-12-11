import { z } from 'zod';

// Серверні змінні оточення (design.md, D7).
//
// Суфікс `.server.ts` — це захист: import protection у Start забороняє
// файли `**/*.server.*` у клієнтському оточенні (у build — помилка збірки,
// у dev — заглушка з попередженням). Тому ключ TMDB не має шляху в браузер.
//
// Розбір іде під час імпорту, а src/server.ts імпортує модуль першим —
// тож без валідного env сервер не стартує, а не падає на першому запиті.

const schema = z.object({
    TMDB_API_KEY: z.string().min(1),
    APP_URL: z.url(),
    // Лише для e2e: dev-сервер ходить у локальний мок TMDB (design.md, D11).
    // У .env і на Netlify не задається.
    TMDB_API_URL: z.url().default('https://api.themoviedb.org/3')
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
    const result = schema.safeParse(source);

    if (!result.success) {
        throw new Error(`Invalid environment variables:\n${ z.prettifyError(result.error) }`);
    }

    return result.data;
}

export const env = parseEnv(process.env);
