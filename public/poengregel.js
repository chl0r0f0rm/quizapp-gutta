// Brukes av både serveren (som bestemmer) og skjermene (som viser verdien synke).
// Riktig svar gir alltid minst. Oppå det kommer tidspoeng, som stuper de første sekundene og så flater ut.
// bruktMs = tida fra svarknappene åpnet til laget svarte.
const FALL = 4; // høyere tall straffer trege svar hardere
export function verdi({ maks, minst, fullMs }, bruktMs) {
  const brukt = Math.min(1, Math.max(0, bruktMs) / fullMs);
  return Math.round((minst + (maks - minst) * Math.exp(-FALL * brukt)) / 5) * 5;
}

// Streak: litt ekstra fra og med rekke nummer «fra», og mer for hvert nye riktige svar på rad.
export const rekkebonus = ({ fra, bonus, maks }, rekke) => (rekke < fra ? 0 : Math.min(maks, bonus * (rekke - fra + 1)));

// ---------- slider-spørsmål: riktig svar er et tall, og lagene gjetter på en skala ----------
const GRENSE = 0.2; // er man mer enn en femdel av skalaen unna, blir det ingen poeng
export const erSlider = (s) => typeof s.riktig === 'number';

// 1 på blinken, og jevnt ned mot 0 ved grensen.
export const naerhet = ({ min, maks }, fasit, valg) => Math.max(0, 1 - Math.abs(valg - fasit) / ((maks - min) * GRENSE));

// Uten regnefeil av typen 0,30000000000000004.
export const avstand = (a, b) => Number(Math.abs(a - b).toFixed(6));

const desimaler = (n) => (String(n).split('.')[1] ?? '').length;

// Passe store hopp når spørsmålet ikke bestemmer det selv: høyst 400 fra ende til ende.
export function finnSteg({ riktig, min, maks, steg }) {
  if (steg) return steg;
  let hopp = 10 ** -Math.max(...[riktig, min, maks].map(desimaler));
  for (let i = 0; (maks - min) / hopp > 400; i++) hopp *= [2, 2.5, 2][i % 3];
  return Number(hopp.toFixed(6));
}

export function paaSkalaen({ min, maks, steg }, v) {
  const n = min + Math.round((Math.min(maks, Math.max(min, v)) - min) / steg) * steg;
  return Math.min(maks, Number(n.toFixed(Math.max(desimaler(min), desimaler(steg)))));
}

// Mellomrom først fra 10 000, så årstall ser ut som årstall.
export function tallTekst(n, enhet = '') {
  const [hel, des] = String(Math.abs(n)).split('.');
  const gruppert = hel.length > 4 ? hel.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : hel;
  return `${n < 0 ? '−' : ''}${gruppert}${des ? `,${des}` : ''}${enhet ? `\u00a0${enhet}` : ''}`;
}
