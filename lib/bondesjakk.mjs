// Bondesjakk: tre på rad på et brett med ni kategorier. Turen går på rundgang. Laget som har tur,
// velger rute og svarer først. Svarer de feil, kan de andre buzze og stjele ruta.
// Det meste (buzzeren, svarene og dommen) arves fra Jeopardy. Her er bare det som er annerledes.
import { Jeopardy, brukbart, trekkRuter } from './jeopardy.mjs';

export const RUTER = 9;
const VERDI = 100; // for hver rute laget tar
const SEIER = 600; // ekstra for tre på rad, så vinneren står øverst selv om noen har flere ruter
const LINJER = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// Spørsmålene til én rute, de middels vanskelige først. Tar ingen ruta, kommer neste spørsmål.
export function sjakkKo(kategori, skriv, brukt) {
  const ruter = trekkRuter(kategori, skriv, brukt);
  return [2, 1, 3, 0, 4].map((i) => ruter[i]).filter(Boolean);
}

export class Bondesjakk extends Jeopardy {
  // ruter: [{ navn, ko: [spørsmål] }], én for hver rute.
  constructor(spill, ruter, skriv) {
    super(spill, ruter, skriv);
    this.eier = Array(RUTER).fill(null); // id til laget som har ruta
    this.linje = null; // de tre rutene som vant
    this.spurt = 0;
  }

  get ferdig() {
    return !!this.linje || this.eier.every(Boolean);
  }

  // Etter hvert spørsmål går turen videre, uansett hvem som tok ruta.
  visBrett() {
    if (this.eier && !this.ferdig) this.nesteVelger();
    super.visBrett();
  }

  velg(id, k) {
    if (this.spill.fase !== 'brett' || this.ferdig) return false;
    if (id !== null && id !== this.velger) throw new Error('Det er ikke {deres|din} tur til å velge.');
    const rute = Number.isInteger(k) ? this.brett[k] : null;
    if (!rute || this.eier[k]) return false;
    this.spill.taBilde({ eier: [...this.eier], velger: this.velger, forrigeNr: this.forrigeNr, spurt: this.spurt, k });
    const s = rute.ko[rute.neste++ % rute.ko.length];
    this.spurt++;
    this.still(s, VERDI, this.spurt, { rute: k });
    return true;
  }

  // Samme rute på nytt, med et annet spørsmål. Tre på rad kan ikke ha skjedd før et spørsmål ble stilt.
  paaNytt({ eier, velger, forrigeNr, spurt, k }) {
    const { spill } = this;
    Object.assign(this, { velger, forrigeNr, spurt, linje: null, eier: eier.map((id) => (spill.spillere.has(id) ? id : null)) });
    if (!spill.spillere.has(velger)) this.nesteVelger();
    for (const rute of this.brett) rute.ko = rute.ko.map((s) => (spill.vist.has(s.sporsmal) ? spill.ferskt(s, brukbart(this.skriv)) : s));
    spill.gaaTil('brett');
    this.velg(null, k);
  }

  // Laget som valgte, svarer først. Er det ikke tilkoblet, går buzzeren rett på.
  aapne() {
    const n = this.spill.naa;
    const v = this.spill.spillere.get(this.velger);
    if (n.svar.size || !v || !this.spill.paa(v)) return super.aapne();
    n.aapnet = Date.now();
    n.svarer = v.id;
    n.ms = null;
    n.skrevet = '';
    this.spill.gaaTil('prov', this.skriv ? this.spill.regler.skrivMs : this.spill.regler.velgMs, () => this.avgjor(false));
  }

  // Ingen minuspoeng her. Riktig svar tar ruta, og tre på rad avslutter spillet.
  avgjor(riktig, valg = null) {
    const { spill } = this;
    const n = spill.naa;
    const s = spill.spillere.get(n.svarer);
    if (!s) return this.videreEllerFasit();
    const ms = n.ms ?? Date.now() - n.aapnet;
    const svar = this.skriv ? n.skrevet || (riktig ? n.riktig : '') : n.alternativer[valg] ?? '';
    const x = { nr: spill.nr, valg, svar, jeopardy: true, riktig, ms, sek: Math.round(ms / 100) / 10, poeng: 0 };
    n.svarer = null;
    if (riktig) {
      this.eier[n.rute] = s.id;
      this.linje = LINJER.find((l) => l.every((i) => this.eier[i] === s.id)) ?? null;
      x.poeng = VERDI + (this.linje ? SEIER : 0);
      n.vinner = s;
    }
    n.svar.set(s.id, x);
    s.poeng += x.poeng;
    s.historikk.push(x);
    if (riktig) return this.avslor();
    this.videreEllerFasit();
  }

  videre() {
    const { fase } = this.spill;
    if (fase === 'buzz') this.avslor();
    else if (fase === 'fasit') this.visBrett(); // vinneren vises på brettet før resultatet
    else if (fase === 'brett' && this.ferdig) this.spill.tilTavle('slutt');
    else if (fase === 'slutt') this.spill.nullstill();
  }

  // Et lag som blir kastet ut, mister rutene sine, med mindre spillet alt er avgjort.
  fjernet(id) {
    if (!this.linje) this.eier = this.eier.map((e) => (e === id ? null : e));
    super.fjernet(id);
  }

  brettTilSkjerm() {
    return undefined; // rutene står i ruter, se under
  }

  visning(ut, id, gm) {
    super.visning(ut, id, gm);
    const { spill } = this;
    const kort = (pid) => { const s = spill.spillere.get(pid); return s ? { nr: s.nr, navn: s.navn, figur: s.figur } : null; };
    Object.assign(ut.jeopardy, {
      form: 'bondesjakk',
      ruter: this.brett.map((r, i) => ({ navn: r.navn, eier: kort(this.eier[i]) })),
      linje: this.linje,
      ferdig: this.ferdig,
    });
    if (ut.sporsmal) ut.sporsmal.rute = spill.naa.rute;
  }
}
