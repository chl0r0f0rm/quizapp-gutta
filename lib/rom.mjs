// Hver quiz har sitt eget rom, med egne spillere, poeng og storskjerm.
// Koden er lett å lese opp og skrive: tre bokstaver og et tall. I, O, Q, 0 og 1 er ikke med, for de forveksles.
export { rensRom } from '../public/romkode.js';

const BOKSTAVER = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const TALL = '23456789';
const trekk = (tegn) => tegn[crypto.getRandomValues(new Uint32Array(1))[0] % tegn.length];
export const nyRomkode = () => trekk(BOKSTAVER) + trekk(BOKSTAVER) + trekk(BOKSTAVER) + trekk(TALL);

// Nettleseren som lager rommet, får nøkkelen. Den som har den, er gamemaster.
export const nyNokkel = () => crypto.randomUUID();

export const ROMTID = 12 * 60 * 60 * 1000; // så lenge lever et rom

// Er en quiz i gang når tida er ute, får rommet litt til, men aldri mer enn dobbelt så lang tid. 0 betyr at det skal stenges.
export function ventMedStenging(quiz, opprettet, romtid) {
  const iGang = quiz && !['lobby', 'slutt'].includes(quiz.spill.fase);
  return iGang && Date.now() < opprettet + 2 * romtid ? romtid / 12 : 0;
}

export const BORTE = { feil: 'Rommet finnes ikke lenger.', borte: true };

// Rom som lages for å prøve en ny versjon på nett, har et kjennemerke som begynner slik. De er ikke med i statistikken.
const PROVE = 'prove-';
export const erProve = (eier) => !!eier?.startsWith(PROVE);

// Egne spørsmål hører til nettleseren som lagde rommet. Vi lagrer bare et avtrykk av kjennemerket den sender.
export async function eierAv(vertsid) {
  if (typeof vertsid !== 'string' || vertsid.length < 20 || vertsid.length > 80) return crypto.randomUUID();
  const avtrykk = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(vertsid));
  return (vertsid.startsWith(PROVE) ? PROVE : '') + [...new Uint8Array(avtrykk)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
