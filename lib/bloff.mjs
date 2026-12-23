// Bløffen: lagene skriver hvert sitt falske svar, og TV-en blander dem med det riktige.
// Poeng for å finne sannheten, og for hvert lag som går på løgnen din.
import { Modus } from './modus.mjs';
import { norm, sammeSvar } from './tekst.mjs';
import { erSlider } from '../public/poengregel.js';

const SANT = 100;
const LURT = 50; // for hvert lag som velger løgnen
const MAKS_SVAR = 40;
const MINST = 4; // så mange svar å velge mellom. Er det for få løgner, fyller spørsmålets egne på.
const MAKS_LOGNER = 9; // flere får ikke plass på TV-en

// Noen spørsmål gir ikke mening uten alternativene, og tall på en skala er det ikke noe å lyve om.
export const kanBloffes = (s) => !erSlider(s) && !s.kunValg;

// Alle svarene må se like ut, ellers røper skrivemåten hva som er sant.
export function pynt(s) {
  const t = String(s).trim().replace(/^[«"'“”]+|[»"'“”.!?…,;: ]+$/g, '').trim();
  return t.charAt(0).toLocaleUpperCase('nb') + t.slice(1);
}

export class Bloff extends Modus {
  constructor(spill, runder) {
    super(spill, 'bloff');
    this.antall = Math.min(runder, spill.ko.length);
    this.nyRunde();
  }

  nyRunde() {
    const { spill } = this;
    const bilde = spill.taBilde();
    this.s = spill.ko[spill.nr++];
    bilde.tekst = this.s.sporsmal;
    spill.brukt.add(this.s.sporsmal);
    spill.vist.add(this.s.sporsmal);
    this.logner = new Map(); // id -> tekst
    this.valg = new Map(); // id -> plassen til svaret laget valgte
    this.svarene = []; // { tekst, av: [id], sant }
    this.poeng.clear();
    spill.gaaTil('skriv', spill.regler.bloffMs, () => this.blandt());
  }

  paaNytt() {
    this.spill.byttViste(kanBloffes);
    this.nyRunde();
  }

  levert(id) {
    return this.spill.fase === 'skriv' ? this.logner.has(id) : this.spill.fase === 'velg' && this.valg.has(id);
  }

  svar(id, valg, tekst) {
    const { fase } = this.spill;
    if (!this.spill.spillere.has(id) || this.levert(id)) return false;
    if (fase === 'skriv') {
      const t = pynt(this.spill.rens(tekst, MAKS_SVAR));
      if (!norm(t)) return false;
      if (sammeSvar(t, this.s.riktig)) throw new Error('Oi, det er det riktige svaret! Skriv en løgn i stedet.');
      this.logner.set(id, t);
    } else if (fase === 'velg') {
      const s = Number.isInteger(valg) ? this.svarene[valg] : null;
      if (!s) return false;
      if (s.av.includes(id)) throw new Error('Den løgnen er {deres|din} egen. Velg en annen.');
      this.valg.set(id, valg);
    } else return false;
    this.sjekk();
    this.spill.meld();
    return true;
  }

  sjekk() {
    if (!this.alleHarLevert()) return;
    if (this.spill.fase === 'skriv') this.blandt();
    else if (this.spill.fase === 'velg') this.avslor();
  }

  skynd(fase) {
    if (fase === 'skriv') this.blandt();
    else if (fase === 'velg') this.avslor();
  }

  // Like løgner blir til én, og alle som skrev den, får poeng for den.
  blandt() {
    const logner = [];
    for (const [id, tekst] of this.logner) {
      const lik = logner.find((x) => sammeSvar(x.tekst, tekst));
      if (lik) lik.av.push(id);
      else logner.push({ tekst, av: [id], sant: false });
    }
    const med = this.spill.stokk(logner).slice(0, MAKS_LOGNER);
    for (const f of this.spill.stokk(this.s.feil)) {
      if (med.length >= MINST - 1) break;
      if (!med.some((x) => sammeSvar(x.tekst, f))) med.push({ tekst: pynt(f), av: [], sant: false });
    }
    this.svarene = this.spill.stokk([...med, { tekst: pynt(this.s.riktig), av: [], sant: true }]);
    this.spill.gaaTil('velg', this.spill.regler.gjettMs, () => this.avslor());
  }

  avslor() {
    const rader = new Map(this.lag.map((s) => {
      const valgt = this.svarene[this.valg.get(s.id)];
      const lurte = [...this.valg].filter(([id, v]) => id !== s.id && this.svarene[v].av.includes(s.id)).length;
      return [s.id, { poeng: (valgt?.sant ? SANT : 0) + lurte * LURT, svar: valgt?.tekst ?? '', riktig: !!valgt?.sant, lurte }];
    }));
    this.rader = rader;
    this.delUt(rader);
  }

  fjernet(id) {
    this.logner.delete(id);
    this.valg.delete(id);
  }

  visning(ut, id, gm) {
    const { fase } = this.spill;
    const fasit = fase === 'fasit';
    const m = ut.modus = { form: this.form };
    if (fase === 'slutt') return;
    m.tema = this.s.kategori;
    m.tekst = this.s.sporsmal;
    m.antallLevert = (fase === 'skriv' ? this.logner : this.valg).size;
    if (fase !== 'skriv') {
      m.svarene = this.svarene.map((x, i) => ({
        tekst: x.tekst,
        ...((gm || fasit) && { av: this.korte(x.av), sant: x.sant }),
        ...(fasit && { valgtAv: this.korte([...this.valg].filter(([, v]) => v === i).map(([pid]) => pid)) }),
      }));
    }
    if (gm || fasit) Object.assign(m, { riktig: this.s.riktig, fakta: this.s.fakta ?? '' });
    if (gm) {
      m.levert = Object.fromEntries(this.lag.map((s) => [s.nr, { logn: this.logner.get(s.id) ?? null, valgt: this.svarene[this.valg.get(s.id)]?.tekst ?? null }]));
    }
    if (ut.meg) {
      const r = fasit ? this.rader.get(id) : null;
      Object.assign(m, {
        logn: this.logner.get(id) ?? null,
        valgt: this.svarene[this.valg.get(id)]?.tekst ?? null,
        egen: this.svarene.findIndex((x) => x.av.includes(id)),
        ...(r && { fant: r.riktig, lurte: r.lurte }),
      });
    }
  }
}
