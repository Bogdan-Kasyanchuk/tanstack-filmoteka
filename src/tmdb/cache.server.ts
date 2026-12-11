import { getResponseHeader, setResponseHeader } from '@tanstack/react-start/server';

import { FRESHNESS, type FreshnessClass } from './freshness';

// CDN-заголовки поточної відповіді за класом свіжості (design.md, D10).
//
// Клієнтський виклик server fn — окрема GET-відповідь, і вона отримує
// заголовки свого класу. Під час SSR усі loadX пишуть у ту саму відповідь
// документа, тому заголовок не перезаписується, а звужується: документ
// кешується за найкоротшим класом серед своїх даних, `no-store` — понад усе.

const CDN_HEADER = 'Netlify-CDN-Cache-Control';
const NO_STORE = 'no-store';

export function cacheFor(freshness: FreshnessClass) {
    // Свіжість у браузері тримає Query (`staleTime`), HTTP-кеш браузера
    // лише віддавав би застарілу відповідь повз нього.
    setResponseHeader('Cache-Control', 'public, max-age=0, must-revalidate');

    const current = getResponseHeader(CDN_HEADER);
    const next = cdnHeader(freshness);

    if (current === undefined || sMaxAge(next) < sMaxAge(current)) {
        setResponseHeader(CDN_HEADER, next);
    }
}

// `durable` — спільний кеш для всіх edge-вузлів Netlify, а не лише для того,
// що відповів першим. Заголовок бачить лише CDN Netlify, браузер — ні.
function cdnHeader(freshness: FreshnessClass) {
    const cdn = FRESHNESS[ freshness ].cdn;

    if (cdn === null) {
        return NO_STORE;
    }

    return `public, durable, s-maxage=${ cdn.sMaxAge }, stale-while-revalidate=${ cdn.staleWhileRevalidate }`;
}

// `no-store` — нуль секунд, тож менший за будь-який клас.
function sMaxAge(header: string) {
    const match = /s-maxage=(\d+)/.exec(header);

    return match ? Number(match[ 1 ]) : 0;
}
