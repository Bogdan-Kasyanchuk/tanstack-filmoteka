// Залишок, що для від'ємних чисел теж дає 0…m−1 (`-1 % 20 === -1` у JS).
// Його беруть каруселі з необмеженою позицією: hero головної (`ringSlots`,
// `useHeroCarousel`) і кільце фото людини (`ringWindow`).
export function mod(n: number, m: number) {
    return ((n % m) + m) % m;
}
