// Брейкпоінти в пікселях — ті самі числа, що й `--breakpoint-*` у
// src/styles/app.css. Потрібні там, де CSS недоступний: атрибут `sizes`
// у картинок, `matchMedia`. Тест breakpoints.test.ts стежить за збігом.
export const breakpoints = {
    sm: 480,
    md: 768,
    lg: 1024,
    xl: 1320,
    xxl: 1440
} as const;

export type Breakpoint = keyof typeof breakpoints;
