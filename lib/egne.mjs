// Spørsmålene gamemaster legger til selv. Her sjekkes de; hvor de lagres, bestemmer server.mjs og worker.mjs.
import { sjekkEtt } from './spill.mjs';

const MAKS_ANTALL = 1000;

function tekst(v, maks, hva, valgfri = false) {
  const t = String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!t && !valgfri) throw new Error(`${hva} mangler.`);
  if (t.length > maks) throw new Error(`${hva} er for langt. Høyst ${maks} tegn.`);
  return t;
}

export function rensEget(d, finnes) {
  const felles = { kategori: tekst(d.kategori, 30, 'Kategorien'), sporsmal: tekst(d.sporsmal, 120, 'Spørsmålet') };
  const niva = d.niva === undefined ? 3 : d.niva;
  const fakta = tekst(d.fakta, 160, 'Teksten etterpå', true);
  const s = d.slider === true
    ? { ...felles, riktig: d.riktig, min: d.min, maks: d.maks, enhet: tekst(d.enhet, 15, 'Enheten', true), fakta }
    : { ...felles, riktig: tekst(d.riktig, 60, 'Riktig svar'), feil: [0, 1, 2].map((i) => tekst(d.feil?.[i], 60, `Feil svar ${i + 1}`)), niva, fakta };
  if (d.slider === true && ![s.riktig, s.min, s.maks].every(Number.isFinite)) throw new Error('Riktig tall og begge endene av skalaen må være tall.');
  sjekkEtt(s, 'Spørsmålet');
  if (finnes.length >= MAKS_ANTALL) throw new Error('Det er ikke plass til flere egne spørsmål. Slett noen først.');
  return s;
}

// Legger de egne spørsmålene inn i kategoriene sine. Nye kategorier regnes som vanlig quiz, ikke jul.
export function medEgne(kategorier, egne) {
  const alle = kategorier.map((k) => ({ ...k, sporsmal: [...k.sporsmal] }));
  for (const s of egne) {
    const likt = (k) => k.kategori.toLocaleLowerCase('nb') === s.kategori.toLocaleLowerCase('nb');
    let k = alle.find(likt);
    if (!k) alle.push(k = { kategori: s.kategori, vanlig: true, sporsmal: [] });
    k.sporsmal.push({ ...s, egen: true });
  }
  return alle;
}
