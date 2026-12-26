// Jeopardy: laget som har tur, velger kategori og verdi på mobilen. Spørsmålet vises ord for ord mens buzzeren er åpen.
// Førstemann får svare, og imens står spørsmålet stille.
// Spillet selv (klokka, lagene og poengene) ligger i spill.mjs. Her er bare reglene som er annerledes.
import { trekkReaksjon } from './reaksjoner.mjs';
import { erSlider } from '../public/poengregel.js';

export const RADER = 5;
export const VERDI = 100; // øverste rad. De neste er 200, 300 og så videre
const MAKS_SVAR = 60;

// Slider-spørsmål passer ikke til buzzer. Noen spørsmål gir ikke mening uten alternativene («Hvilket av disse …»).
export const brukbart = (skriv) => (s) => !erSlider(s) && !(skriv && s.kunValg);
const brukbare = (k, skriv) => k.sporsmal.filter(brukbart(skriv));
export const tilBrett = (k, skriv) => brukbare(k, skriv).length >= RADER;
const nivaa = (s) => s.niva ?? 3;

// Ett spørsmål til hver rad, det letteste øverst. Egne spørsmål som ikke er brukt, går foran.
export function trekkRuter(kategori, skriv, brukt) {
  const alle = brukbare(kategori, skriv);
  if (alle.filter((s) => !brukt.has(s.sporsmal)).length < RADER) for (const s of alle) brukt.delete(s.sporsmal);
  const ledige = alle.filter((s) => !brukt.has(s.sporsmal)).map((s) => ({ s, flaks: Math.random() - !!s.egen }));
  const ruter = [];
  const ta = (rad, maksUnna) => {
    const unna = (x) => Math.abs(nivaa(x.s) - rad);
    const best = ledige.filter((x) => unna(x) <= maksUnna).sort((a, b) => unna(a) - unna(b) || a.flaks - b.flaks)[0];
    if (best) ruter[rad] = ledige.splice(ledige.indexOf(best), 1)[0].s;
  };
  const rader = Array.from({ length: RADER }, (_, i) => i + 1);
  for (const rad of rader) ta(rad, 0);
  for (const rad of rader) if (!ruter[rad]) ta(rad, Infinity);
  for (const s of ruter) if (s) brukt.add(s.sporsmal);
  return ruter.filter(Boolean).sort((a, b) => nivaa(a) - nivaa(b)).map((s) => ({ ...s, kategori: kategori.kategori }));
}

export class Jeopardy {
  // brett: [{ navn, ruter: [spørsmål] }]. skriv: lagene skriver svaret, og gamemaster dømmer.
  constructor(spill, brett, skriv) {
    this.spill = spill;
    this.brett = brett;
    this.skriv = skriv;
    this.tatt = new Set(); // «kategori-rad»
    this.velger = null; // id til laget som velger neste rute
    this.nesteVelger(true);
    this.visBrett();
  }

  get lag() {
    return [...this.spill.spillere.values()];
  }

  get ferdig() {
    return this.tatt.size >= this.brett.length * RADER;
  }

  visBrett() {
    this.spill.naa = null;
    this.spill.reaksjon = null;
    this.spill.gaaTil('brett');
  }

  // Førstemann trekkes. Ellers går turen videre i rekka, helst til et lag som er tilkoblet.
  nesteVelger(tilfeldig = false) {
    const paa = this.lag.filter((s) => this.spill.paa(s));
    const liste = paa.length ? paa : this.lag;
    if (!liste.length) { this.velger = null; return; }
    const naa = this.spill.spillere.get(this.velger)?.nr ?? this.forrigeNr ?? 0;
    const neste = tilfeldig ? liste[Math.floor(Math.random() * liste.length)] : liste.find((s) => s.nr > naa) ?? liste[0];
    this.settVelger(neste);
  }

  settVelger(s) {
    this.velger = s.id;
    this.forrigeNr = s.nr;
  }

  // id er null når gamemaster velger for laget.
  velg(id, k, rad) {
    if (this.spill.fase !== 'brett') return false;
    if (id !== null && id !== this.velger) throw new Error('Det er ikke {deres|din} tur til å velge.');
    const s = Number.isInteger(k) && Number.isInteger(rad) ? this.brett[k]?.ruter[rad] : null;
    const rute = `${k}-${rad}`;
    if (!s || this.tatt.has(rute)) return false;
    this.spill.taBilde({ tatt: new Set(this.tatt), velger: this.velger, forrigeNr: this.forrigeNr, k, rad });
    this.tatt.add(rute);
    this.still(s, (rad + 1) * VERDI, this.tatt.size);
    return true;
  }

  // Samme rute på nytt, med et annet spørsmål. bilde er det velg() tok vare på.
  paaNytt({ tatt, velger, forrigeNr, k, rad }) {
    Object.assign(this, { tatt, velger, forrigeNr });
    if (!this.spill.spillere.has(velger)) this.nesteVelger();
    for (const [i, kol] of this.brett.entries()) kol.ruter = kol.ruter.map((s, r) => (!tatt.has(`${i}-${r}`) && this.spill.vist.has(s.sporsmal) ? this.spill.ferskt(s, brukbart(this.skriv)) : s));
    this.spill.gaaTil('brett');
    this.velg(null, k, rad);
  }

  // Nytt spørsmål. Bondesjakk bruker det samme.
  still(s, verdi, nr, ekstra = {}) {
    this.spill.nr = nr;
    this.spill.vist.add(s.sporsmal);
    this.spill.bilder.at(-1).tekst = s.sporsmal;
    const alternativer = this.skriv ? [] : this.spill.stokk([s.riktig, ...s.feil]);
    this.spill.naa = {
      ...s,
      slider: null,
      alternativer,
      fasit: this.skriv ? null : alternativer.indexOf(s.riktig),
      verdi,
      svar: new Map(), // lagene som har prøvd, i rekkefølge
      svarer: null, // id til laget som har buzzet
      skrevet: '',
      aapnet: 0,
      vinner: null,
      ord: s.sporsmal.trim().split(/\s+/).length,
      vist: 1, // ord som er vist. Oppdateres når spørsmålet stopper, se ordVist
      ...ekstra,
    };
    this.spill.reaksjon = null;
    this.begynn();
    this.spill.meld();
  }

  // Buzzeren er åpen fra første ord. Bondesjakk har lesetid i stedet.
  begynn() { this.aapne(); }

  // Er ikke hele spørsmålet vist, fortsetter det der det stoppet. Tida til å buzze begynner først når alt er vist.
  aapne() {
    const n = this.spill.naa;
    n.svarer = null;
    n.aapnet = Date.now();
    if (n.vist < n.ord) this.spill.gaaTil('les', (n.ord - n.vist) * this.spill.regler.tempoMs, () => this.heleVist());
    else this.heleVist();
  }

  heleVist() {
    this.spill.naa.vist = this.spill.naa.ord;
    this.spill.gaaTil('buzz', this.spill.regler.buzzMs, () => this.avslor());
  }

  // Ord som er vist akkurat nå. Storskjermen regner likt ut fra tida som er igjen.
  get ordVist() {
    const { fase, frist, regler, naa: n } = this.spill;
    if (fase !== 'les' || n.vist === n.ord) return n.vist;
    return Math.min(n.ord, Math.max(n.vist, n.ord - Math.ceil((frist - Date.now()) / regler.tempoMs)));
  }

  get buzzerAapen() {
    const { fase, naa: n } = this.spill;
    return fase === 'buzz' || (fase === 'les' && n.vist < n.ord);
  }

  // nr er spørsmålet laget så da det trykket, så et forsinket trykk ikke teller på neste.
  buzz(id, nr) {
    const s = this.spill.spillere.get(id);
    const n = this.spill.naa;
    if (!s || !this.buzzerAapen || nr !== this.spill.nr || n.svar.has(id)) return false;
    n.vist = this.ordVist;
    n.svarer = id;
    n.ms = Date.now() - n.aapnet;
    n.skrevet = '';
    this.spill.reager('forst', s);
    this.spill.gaaTil('prov', this.skriv ? this.spill.regler.skrivMs : this.spill.regler.velgMs, () => this.avgjor(false));
    this.spill.meld();
    return true;
  }

  svar(id, valg, tekst) {
    const n = this.spill.naa;
    if (this.spill.fase !== 'prov' || n.svarer !== id) return false;
    if (this.skriv) {
      n.skrevet = this.spill.rens(tekst, MAKS_SVAR);
      if (!n.skrevet) return false;
      this.spill.gaaTil('dom');
    } else {
      if (!Number.isInteger(valg) || valg < 0 || valg > 3 || this.feilValg.includes(valg)) return false;
      this.avgjor(valg === n.fasit, valg);
    }
    this.spill.meld();
    return true;
  }

  // Gamemaster kan også dømme før laget har skrevet noe, hvis de sier svaret høyt.
  dom(riktig, nr) {
    const s = this.spill.spillere.get(this.spill.naa?.svarer);
    if (!this.skriv || !['prov', 'dom'].includes(this.spill.fase) || s?.nr !== nr || typeof riktig !== 'boolean') return;
    this.avgjor(riktig);
    this.spill.meld();
  }

  get feilValg() {
    return [...this.spill.naa.svar.values()].filter((x) => x.valg !== null && !x.riktig).map((x) => x.valg);
  }

  avgjor(riktig, valg = null) {
    const { spill } = this;
    const n = spill.naa;
    const s = spill.spillere.get(n.svarer);
    const svar = this.skriv ? n.skrevet || (riktig ? n.riktig : '') : n.alternativer[valg] ?? '';
    const x = { nr: spill.nr, valg, svar, jeopardy: true, riktig, ms: n.ms, sek: Math.round(n.ms / 100) / 10, poeng: riktig ? n.verdi : -n.verdi };
    n.svar.set(s.id, x);
    n.svarer = null;
    s.poeng += x.poeng;
    s.historikk.push(x);
    if (riktig) {
      n.vinner = s;
      this.settVelger(s);
      return this.avslor();
    }
    this.videreEllerFasit();
  }

  // Andre lag får prøve, så lenge det er noen igjen og mer enn ett alternativ å velge mellom.
  videreEllerFasit() {
    const n = this.spill.naa;
    const igjen = this.lag.some((s) => this.spill.paa(s) && !n.svar.has(s.id));
    if (igjen && (this.skriv || this.feilValg.length < 3)) this.aapne();
    else this.avslor();
  }

  avslor() {
    const { spill } = this;
    const n = spill.naa;
    n.svarer = null;
    const bommet = [...n.svar.keys()].map((id) => spill.spillere.get(id)).filter(Boolean);
    if (n.vinner) spill.reager('riktig', n.vinner);
    else if (bommet.length) spill.reager('feil', bommet[Math.floor(Math.random() * bommet.length)]);
    else spill.reager('ingen');
    for (const s of this.lag) {
      const x = n.svar.get(s.id);
      s.mobil = spill.trekk(!x ? 'ingen' : x.riktig ? 'riktig' : 'feil').mobil;
    }
    spill.gaaTil('fasit');
  }

  videre() {
    const { fase } = this.spill;
    if (fase === 'buzz') this.avslor();
    else if (fase === 'fasit') { if (this.ferdig) this.spill.tilTavle('slutt'); else this.visBrett(); }
    else if (fase === 'slutt') this.spill.nullstill();
  }

  // Gamemaster avslutter før brettet er tomt.
  resultat() {
    if (this.spill.fase === 'brett') this.spill.tilTavle('slutt');
  }

  fjernet(id) {
    if (this.velger === id) this.nesteVelger();
    if (this.spill.naa?.svarer === id) this.videreEllerFasit();
  }

  // Kolonnene med verdiene som er igjen. Bondesjakk viser rutene på sin egen måte.
  brettTilSkjerm() {
    return this.brett.map((k, i) => ({ navn: k.navn, ruter: k.ruter.map((_, r) => (this.tatt.has(`${i}-${r}`) ? null : (r + 1) * VERDI)) }));
  }

  // Legges til det skjermene får fra før.
  visning(ut, id, gm) {
    const { spill } = this;
    const n = spill.naa;
    const kort = (pid) => { const s = spill.spillere.get(pid); return s ? { nr: s.nr, navn: s.navn, figur: s.figur } : null; };
    ut.jeopardy = { skriv: this.skriv, velger: kort(this.velger) };
    if (spill.fase === 'brett') ut.jeopardy.brett = this.brettTilSkjerm();
    if (ut.sporsmal) {
      const fasit = spill.fase === 'fasit';
      Object.assign(ut.sporsmal, {
        verdi: n.verdi,
        svarer: kort(n.svarer),
        feilValg: this.feilValg,
        bommet: [...n.svar].filter(([pid, x]) => !x.riktig && spill.spillere.has(pid)).map(([pid, x]) => ({ ...kort(pid), svar: x.svar })),
        ...((gm || spill.fase === 'dom') && { skrevet: n.skrevet }),
        ...((gm || fasit) && { fasitTekst: n.riktig }),
        ord: { vist: n.vist, antall: n.ord, ms: spill.regler.tempoMs },
      });
      // Mobilene får ikke mer enn det som står på storskjermen, så ingen kan lese seg til resten.
      if (id && !gm && !fasit && n.vist < n.ord) {
        ut.sporsmal.tekst = n.sporsmal.trim().split(/\s+/).slice(0, this.ordVist).join(' ');
        if (n.svarer !== id) ut.sporsmal.alternativer = [];
      }
    }
    if (ut.meg) Object.assign(ut.meg, { velger: id === this.velger, svarer: !!n && n.svarer === id, brukt: !!n?.svar.has(id), fikk: n?.svar.get(id)?.poeng ?? 0 });
  }
}
