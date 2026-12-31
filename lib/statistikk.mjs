// Tellerne bak /statistikk: rom, quizer, deltakere og spørsmål.
// Bare summer lagres, aldri navn, romkoder eller hvem som svarte hva. Teksten i egne spørsmål lagres heller ikke.
//
// Hver teller er en nøkkel med noen tall, for eksempel «form:klassisk» -> { quiz: 3, deltakere: 14 }.
// server.mjs har dem i en fil, og worker.mjs i et eget objekt. Et rom fra en gammel versjon kan melde inn tall
// etter en ny, så en nøkkel må bety det samme i alle versjoner.
import { TEMAER } from '../public/temaer.js';
import { FORMNAVN } from '../public/moduser.js';

const REGEL = { flest: Math.max, fra: Math.min }; // resten legges sammen
const leggSammen = (gamle = {}, nye) => ({ ...gamle, ...Object.fromEntries(Object.entries(nye).map(([felt, v]) => [felt, felt in gamle ? (REGEL[felt] ?? ((a, b) => a + b))(gamle[felt], v) : v])) });

// Tellerne som er endret, med de nye tallene.
export const tellOpp = (tall, endringer) => Object.fromEntries(Object.entries(endringer).map(([nokkel, nye]) => [nokkel, leggSammen(tall[nokkel], nye)]));

const maaned = (dato = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit' }).format(dato);

// Et nytt rom.
export const romTall = () => ({ rom: { antall: 1, fra: Date.now() }, [`mnd:${maaned()}`]: { rom: 1 } });

// Det Spill.tell() melder: en fasit, eller at quizen er ferdig.
export function quizTall({ form, ferdig, tema, forste, nye, deltakere, sporsmal }) {
  if (ferdig) return { [`form:${form}`]: { ferdig: 1 } };
  const quiz = Number(forste);
  const svart = sporsmal && { svar: sporsmal.svar, riktige: sporsmal.riktige };
  return {
    [`form:${form}`]: { quiz, deltakere: nye, flest: deltakere, ...(sporsmal ? { sporsmal: 1, ...svart } : { runder: 1 }) },
    [`mnd:${maaned()}`]: { quiz, deltakere: nye, sporsmal: Number(!!sporsmal) },
    ...(forste && { [`tema:${tema}`]: { quiz } }),
    ...(sporsmal && { [sporsmal.egen ? 'egne' : `s:${sporsmal.tekst}`]: { ganger: 1, ...svart } }),
  };
}

// Alle månedene fra den første til den siste, også de uten noe i.
function maaneder(tall) {
  const med = Object.keys(tall).filter((n) => n.startsWith('mnd:')).map((n) => n.slice(4)).sort();
  const ut = [];
  for (let m = med[0]; m && m <= med.at(-1);) {
    ut.push({ maaned: m, rom: 0, quiz: 0, deltakere: 0, sporsmal: 0, ...tall[`mnd:${m}`] });
    const [aar, nr] = m.split('-').map(Number);
    m = nr === 12 ? `${aar + 1}-01` : `${aar}-${String(nr + 1).padStart(2, '0')}`;
  }
  return ut;
}

// Det siden viser. Spørsmål som er tatt ut av quizen, teller med i summene, men ikke i listene.
export function oppsummer(tall, kategorier) {
  const former = Object.keys(FORMNAVN).map((form) => ({ form, quiz: 0, ferdig: 0, deltakere: 0, flest: 0, sporsmal: 0, runder: 0, svar: 0, riktige: 0, ...tall[`form:${form}`] }));
  const sum = (felt) => former.reduce((n, f) => n + f[felt], 0);
  const spilt = (k) => k.sporsmal.filter((s) => tall[`s:${s.sporsmal}`]).map((s) => ({ tekst: s.sporsmal, kategori: k.kategori, ...tall[`s:${s.sporsmal}`] }));
  return {
    siden: tall.rom?.fra ?? null,
    rom: tall.rom?.antall ?? 0,
    quiz: sum('quiz'),
    ferdig: sum('ferdig'),
    deltakere: sum('deltakere'),
    sporsmal: sum('sporsmal'),
    svar: sum('svar'),
    riktige: sum('riktige'),
    former: former.filter((f) => f.form !== 'bloff' || f.quiz), // Bløffen er skjult
    maaneder: maaneder(tall),
    temaer: Object.entries(TEMAER).map(([id, t]) => ({ navn: t.navn, quiz: tall[`tema:${id}`]?.quiz ?? 0 })),
    kategorier: kategorier.map((k) => ({ navn: k.kategori, antall: k.sporsmal.length, spilt: spilt(k).length, ganger: spilt(k).reduce((n, s) => n + s.ganger, 0) })),
    egne: tall.egne?.ganger ?? 0,
    spilte: kategorier.flatMap(spilt),
  };
}
