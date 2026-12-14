import type { LocationRewrite } from '@tanstack/react-router';

import { deLocalizeUrl, localizeUrl } from '@/paraglide/runtime';

// Межа мови в роутері (i18n-routing, D2). Роути канонічні, без `$locale`:
// `input` знімає префікс з адреси браузера (`/uk/movies` → `/movies`),
// `output` додає префікс поточної мови до кожної адреси, яку роутер пише,
// тож `<Link to="/movies">` на uk-сторінці — `/uk/movies`.
//
// Окремий модуль, а не літерал у getRouter(): той самий rewrite бере
// тестовий роутер (tests/unit/router.tsx), без routeTree застосунку.
export const localeRewrite: LocationRewrite = {
    input: ({ url }) => deLocalizeUrl(url),
    output: ({ url }) => localizeUrl(url)
};
