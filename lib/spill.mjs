// Spillreglene. Serveren eier klokka, poengene og fasiten; skjermene bare viser.
import { trekkReaksjon } from './reaksjoner.mjs';
import { avstand, erSlider, finnSteg, naerhet, paaSkalaen, tallTekst, verdi } from '../public/poengregel.js';
import { ANTALL_LAGLYDER } from '../public/lyd.js';
import { Jeopardy, tilBrett, trekkRuter } from './jeopardy.mjs';
import { Bondesjakk, RUTER, sjakkKo } from './bondesjakk.mjs';
import { TEMAER, FORSTE_TEMA, MAKS_QUIZNAVN, passer, vanligeAv } from '../public/temaer.js';

export const REGLER = {
  maks: 150, // riktig svar med en gang
  minst: 50, // riktig svar i siste liten
  feil: 0,
  rekkeFra: 3, // så mange riktige på rad før bonusen begynner (bare vanlig quiz)
  rekkeBonus: 25, // ekstra for hvert riktige svar etter det, til laget bommer
  lesMs: 3000, // spørsmålet vises, svarknappene er låst
  svarMs: 20000, // tid til å svare, og tida poengene synker over
  kategoriMs: 4000, // plakaten før hver ny kategori
  buzzMs: 20000, // Jeopardy: tid til å trykke på buzzeren
  velgMs: 10000, // Jeopardy: tid til å velge blant alternativene etter at man har buzzet
  skrivMs: 45000, // Jeopardy: tid til å skrive svaret etter at man har buzzet
  antall: 20, // spørsmål per runde
  kategorier: 4, // tilfeldige kategorier per runde
  maksSpillere: 30,
  maksNavn: 14,
};

const MAKS_KOLONNER = 6; // så mange kategorier får plass på brettet i Jeopardy

// Alle figurer i alle design, så ingen mister figuren sin når designet byttes.
export const FIGURER = [...new Set(Object.values(TEMAER).flatMap((x) => x.figurer))];

function rensNavn(navn, maks) {
  navn = String(navn ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
  return [...navn].slice(0, maks).join('').trim();
}

export function stokk(liste) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const tekst = (v) => typeof v === 'string' && v.trim();

export function sjekkEtt(s, hvor) {
  if (!tekst(s?.sporsmal)) throw new Error(`${hvor} mangler teksten "sporsmal".`);
  if (erSlider(s)) {
    if (![s.riktig, s.min, s.maks].every(Number.isFinite)) throw new Error(`${hvor} må ha tall både for riktig svar, «min» og «maks».`);
    if (!(s.min < s.riktig && s.riktig < s.maks)) throw new Error(`${hvor} må ha riktig svar et sted mellom «min» og «maks».`);
    if (s.steg !== undefined && !(s.steg > 0)) throw new Error(`${hvor} har et «steg» som ikke er et tall over 0.`);
    return;
  }
  if (s.niva !== undefined && ![1, 2, 3, 4, 5].includes(s.niva)) throw new Error(`${hvor} har en «niva» som ikke er et helt tall fra 1 til 5.`);
  if (!tekst(s.riktig)) throw new Error(`${hvor} mangler "riktig".`);
  if (!Array.isArray(s.feil) || s.feil.length !== 3 || !s.feil.every(tekst)) throw new Error(`${hvor} må ha nøyaktig tre svar i "feil".`);
  if (new Set([s.riktig, ...s.feil]).size !== 4) throw new Error(`${hvor} har to like svaralternativer.`);
}

export function sjekkSporsmal(liste) {
  if (!Array.isArray(liste) || !liste.length) throw new Error('sporsmal.json må være en liste med minst én kategori.');
  for (const [k, kat] of liste.entries()) {
    if (!tekst(kat?.kategori)) throw new Error(`Kategori ${k + 1} i sporsmal.json mangler navnet "kategori".`);
    if (!Array.isArray(kat.sporsmal) || !kat.sporsmal.length) throw new Error(`Kategorien «${kat.kategori}» har ingen spørsmål.`);
    for (const [i, s] of kat.sporsmal.entries()) sjekkEtt(s, `Spørsmål ${i + 1} i «${kat.kategori}»`);
  }
  if (new Set(liste.map((k) => k.kategori)).size !== liste.length) throw new Error('To kategorier i sporsmal.json har samme navn.');
  return liste;
}

// Trekker n tilfeldige kategorier.
// vanlige er hvor mange av kategoriene som er vanlig quiz ("vanlig" i sporsmal.json), fra 0 til alle.
// Resten er jul, eller påske når det designet er valgt.
// Kategorier fra forrige runde kommer sist i køen. De med nye spørsmål gamemaster har lagt til selv («egen») går foran alt.
function trekkKategorier(alle, n, { onsket, forrige, brukt }) {
  const harNye = (k) => k.sporsmal.some((s) => s.egen && !brukt.has(s.sporsmal));
  const kort = stokk(alle).sort((a, b) => harNye(b) - harNye(a) || forrige.has(a.kategori) - forrige.has(b.kategori));
  const vanlige = kort.filter((k) => k.vanlig).slice(0, onsket ?? vanligeAv(n));
  const sesong = kort.filter((k) => !k.vanlig).slice(0, Math.max(0, n - vanlige.length));
  const valgt = stokk([...new Set([...vanlige, ...sesong, ...kort])].slice(0, n)); // kort fyller på hvis en av delene er for liten
  forrige.clear();
  for (const k of valgt) forrige.add(k.kategori);
  return valgt;
}

// Fordeler spørsmålene jevnt på kategoriene. Spørsmål som alt er brukt kommer sist i køen, og egne går foran.
export function trekkRunde(alle, { antall, kategorier, vanlige: onsket, forrige = new Set(), brukt = new Set() }) {
  const n = Math.max(1, Math.min(kategorier, alle.length, antall));
  const valgt = trekkKategorier(alle, n, { onsket, forrige, brukt });
  // Ett og ett spørsmål på rundgang. Har en kategori for få, tar de andre resten.
  const plass = valgt.map(() => 0);
  for (let i = 0, igjen = antall, fulle = 0; igjen > 0 && fulle < n; i = (i + 1) % n) {
    if (plass[i] < valgt[i].sporsmal.length) { plass[i]++; igjen--; fulle = 0; } else fulle++;
  }
  const ko = valgt.flatMap((kat, i) => {
    if (kat.sporsmal.filter((s) => !brukt.has(s.sporsmal)).length < plass[i]) {
      for (const s of kat.sporsmal) brukt.delete(s.sporsmal); // tomt for nye, begynn på nytt i denne kategorien
    }
    const ledige = stokk(kat.sporsmal.filter((s) => !brukt.has(s.sporsmal))).sort((a, b) => !!b.egen - !!a.egen);
    const her = ledige.slice(0, plass[i]);
    // Minst ett slider-spørsmål i hver kategori så lenge det finnes ubrukte.
    const slider = ledige.find(erSlider);
    if (plass[i] > 2 && slider && !her.some(erSlider)) her[plass[i] - 1] = slider;
    return stokk(her).map((s) => ({ ...s, kategori: kat.kategori }));
  });
  for (const s of ko) brukt.add(s.sporsmal);
  return ko;
}

// Brettet i Jeopardy: fem spørsmål i hver kategori, fra lett til vanskelig.
export function trekkBrett(alle, { kategorier, vanlige: onsket, skriv, forrige = new Set(), brukt = new Set() }) {
  const mulige = alle.filter((k) => tilBrett(k, skriv));
  const n = Math.max(1, Math.min(kategorier, mulige.length, MAKS_KOLONNER));
  return trekkKategorier(mulige, n, { onsket, forrige, brukt }).map((k) => ({ navn: k.kategori, ruter: trekkRuter(k, skriv, brukt) }));
}

// Bondesjakk: ni ruter med hver sin kategori.
export function trekkSjakk(alle, { vanlige: onsket, skriv, forrige = new Set(), brukt = new Set() }) {
  const mulige = alle.filter((k) => tilBrett(k, skriv));
  if (mulige.length < RUTER) throw new Error(`Bondesjakk trenger ${RUTER} kategorier med nok spørsmål.`);
  return trekkKategorier(mulige, RUTER, { onsket, forrige, brukt }).map((k) => ({ navn: k.kategori, ko: sjakkKo(k, skriv, brukt), neste: 0 }));
}

export class Spill {
  // egneLyder er filnavnene i team_sounds.
  constructor({ hentSporsmal, vedEndring, egneLyder = [], regler = {} }) {
    this.hentSporsmal = hentSporsmal;
    // Lagene ser bare «Lyd 1», «Lyd 2» og så videre: plassen i denne listen. Vertens egne filer først,
    // så numrene til de innebygde lydene i lyd.js.
    this.lyder = [...egneLyder, ...Array(ANTALL_LAGLYDER).keys()];
    this.vedEndring = vedEndring;
    this.regler = { ...REGLER, ...regler };
    this.spillere = new Map();
    this.nesteNr = 1;
    this.brukt = new Set(); // huskes mellom rundene så lenge serveren går
    this.forrigeKategorier = new Set();
    this.lyd = false;
    this.tema = null; // null til gamemaster har valgt
    this.quiznavn = ''; // tomt: navnet som hører til designet
    this.nullstill();
  }

  nullstill() {
    clearTimeout(this.klokke);
    this.fase = 'lobby';
    this.jeopardy = null; // satt mens en runde Jeopardy er i gang
    this.frist = 0;
    this.ko = [];
    this.nr = 0;
    this.naa = null;
    this.reaksjon = null;
    this.sistTekst = null;
    this.reaksjonNr ??= 0;
  }

  // ---- spillere ----
  bliMed(navn, figur) {
    navn = rensNavn(navn, this.regler.maksNavn);
    if (!navn) throw new Error('Du må skrive et navn.');
    if (this.spillere.size >= this.regler.maksSpillere) throw new Error('Det er fullt rundt bordet.');
    const opptatt = new Set([...this.spillere.values()].map((s) => s.navn.toLowerCase()));
    if (opptatt.has(navn.toLowerCase())) throw new Error('Navnet er tatt. Finn på noe dummere.');
    const s = {
      id: crypto.randomUUID(),
      lydnr: this.trekkLyd(),
      nr: this.nesteNr++,
      navn,
      historikk: [],
      figur: FIGURER.includes(figur) ? figur : FIGURER[0],
      poeng: 0,
      rekke: 0, // riktige svar på rad
      paa: 0,
    };
    this.spillere.set(s.id, s);
    this.meld();
    return s;
  }

  // Alle får en lyd når de blir med, og kan bytte den i lobbyen. Vertens egne filer deles ut først.
  // Andre halvdel av de innebygde er de samme lydene på helium, så vi unngår to lag med samme grunnlyd.
  trekkLyd() {
    const grunn = (nr) => (typeof this.lyder[nr] === 'string' ? nr : `${this.lyder[nr] % (ANTALL_LAGLYDER / 2)}`);
    const brukte = [...this.spillere.values()].map((x) => x.lydnr);
    const ledige = [...this.lyder.keys()].filter((nr) => !brukte.includes(nr));
    const egne = ledige.filter((nr) => typeof this.lyder[nr] === 'string');
    const nye = ledige.filter((nr) => !brukte.some((b) => grunn(b) === grunn(nr)));
    return stokk([egne, nye, ledige].find((x) => x.length))[0];
  }

  velgLyd(id, nr) {
    const s = this.spillere.get(id);
    if (!s) throw new Error('Dere er ikke med lenger.');
    if (this.fase !== 'lobby') throw new Error('Quizen har startet. Da får dere leve med lyden.');
    if (!Number.isInteger(nr) || !(nr in this.lyder)) throw new Error('Den lyden finnes ikke.');
    if ([...this.spillere.values()].some((x) => x !== s && x.lydnr === nr)) throw new Error('Den lyden er tatt.');
    s.lydnr = nr;
    this.meld();
    return this.lyder[nr];
  }

  fjern(nr) {
    const s = [...this.spillere.values()].find((x) => x.nr === nr);
    if (!s) return;
    this.spillere.delete(s.id);
    this.jeopardy?.fjernet(s.id);
    this.sjekkAlleHarSvart();
    this.meld();
  }

  koble(id, delta) {
    const s = this.spillere.get(id);
    if (!s) return;
    s.paa = Math.max(0, s.paa + delta);
    // Mister et lag nettet, skal ikke resten måtte vente på det.
    this.sjekkAlleHarSvart();
    this.meld();
  }

  // ---- spillets gang ----
  gaaTil(fase, ms, deretter) {
    clearTimeout(this.klokke);
    this.fase = fase;
    this.frist = ms ? Date.now() + ms : 0;
    if (ms) {
      this.klokke = setTimeout(() => {
        deretter();
        this.meld();
      }, ms);
    }
  }

  reager(type, lag, unna) {
    this.reaksjon = { ...trekkReaksjon(this.temaId, type, lag?.navn, unna), lag: lag?.nr ?? null, nr: ++this.reaksjonNr };
  }

  stokk(liste) { return stokk(liste); }
  rens(v, maks) { return rensNavn(v, maks); }

  // jeopardy er null for en vanlig quiz, ellers { skriv, form }, der form er 'jeopardy' eller 'bondesjakk'.
  start(antall, kategorier, vanlige, jeopardy = null) {
    if (this.fase !== 'lobby') return;
    if (!this.spillere.size) throw new Error('Ingen har blitt med ennå.');
    const tall = (v, ellers) => (Number.isInteger(v) && v > 0 ? v : ellers);
    for (const s of this.spillere.values()) { s.poeng = 0; s.historikk = []; s.rekke = 0; s.brutt = 0; }
    const alle = this.hentSporsmal().filter((k) => passer(k, this.temaId));
    const valg = {
      antall: tall(antall, this.regler.antall),
      kategorier: tall(kategorier, this.regler.kategorier),
      vanlige: Number.isInteger(vanlige) && vanlige >= 0 ? vanlige : undefined,
      forrige: this.forrigeKategorier,
      brukt: this.brukt,
    };
    this.nr = 0;
    if (jeopardy) {
      const skriv = jeopardy.skriv === true;
      if (jeopardy.form === 'bondesjakk') {
        const ruter = trekkSjakk(alle, { ...valg, skriv });
        this.ko = [];
        this.jeopardy = new Bondesjakk(this, ruter, skriv);
        return this.meld();
      }
      const brett = trekkBrett(alle, { ...valg, skriv });
      this.ko = brett.flatMap((k) => k.ruter);
      this.jeopardy = new Jeopardy(this, brett, skriv);
      return this.meld();
    }
    this.ko = trekkRunde(alle, valg);
    this.nyKategori();
    this.meld();
  }

  // I Jeopardy og Bondesjakk står kategoriene på brettet. Bondesjakk har ingen kø.
  get kategorier() {
    if (this.jeopardy) return this.jeopardy.brett.map((k) => k.navn);
    return [...new Set(this.ko.map((s) => s.kategori))];
  }

  nyKategori() {
    this.naa = null;
    this.reaksjon = null;
    this.gaaTil('kategori', this.regler.kategoriMs, () => this.nyttSporsmal());
  }

  nyttSporsmal() {
    const s = this.ko[this.nr++];
    const slider = erSlider(s) ? { min: s.min, maks: s.maks, steg: finnSteg(s), enhet: s.enhet ?? '' } : null;
    const alternativer = slider ? [] : stokk([s.riktig, ...s.feil]);
    this.naa = {
      ...s,
      slider, // null når det er fire svar å velge mellom
      alternativer,
      fasit: slider ? s.riktig : alternativer.indexOf(s.riktig), // tallet, eller plassen blant alternativene
      svar: new Map(), // lagets id -> { valg, svar, riktig, sek, poeng }
      aapnet: 0,
    };
    this.reaksjon = null;
    this.gaaTil('les', this.regler.lesMs, () => this.aapne());
  }

  aapne() {
    this.naa.aapnet = Date.now();
    this.gaaTil('svar', this.regler.svarMs, () => this.avslor());
  }

  get poengregel() {
    return { maks: this.regler.maks, minst: this.regler.minst, fullMs: this.regler.svarMs };
  }

  // Hvert lag får ett svar. Poengene holdes tilbake til fasiten vises, så tavla ikke røper noe.
  svar(id, valg, tekst) {
    if (this.jeopardy) return this.jeopardy.svar(id, valg, tekst);
    const s = this.spillere.get(id);
    const n = this.naa;
    if (!s || this.fase !== 'svar' || n.svar.has(id)) return false;
    const { slider } = n;
    if (slider ? !Number.isFinite(valg) || valg < slider.min || valg > slider.maks : !Number.isInteger(valg) || valg < 0 || valg > 3) return false;
    const ms = Date.now() - n.aapnet;
    if (slider) valg = paaSkalaen(slider, valg);
    const treff = slider ? naerhet(slider, n.fasit, valg) : Number(valg === n.fasit);
    const riktig = treff > 0; // på slideren holder det å være i nærheten
    n.svar.set(id, {
      nr: this.nr,
      valg,
      svar: slider ? tallTekst(valg, slider.enhet) : n.alternativer[valg],
      slider: !!slider,
      riktig,
      ms,
      sek: Math.round(ms / 100) / 10,
      poeng: riktig ? Math.max(5, Math.round((verdi(this.poengregel, ms) * treff) / 5) * 5) : this.regler.feil,
    });
    if (n.svar.size === 1) this.reager('forst', s);
    this.sjekkAlleHarSvart();
    this.meld();
    return true;
  }

  sjekkAlleHarSvart() {
    if (this.fase !== 'svar' || !this.naa.svar.size) return;
    const aktive = [...this.spillere.values()].filter((s) => s.paa > 0);
    if (aktive.length && aktive.every((s) => this.naa.svar.has(s.id))) this.avslor();
  }

  avslor() {
    const n = this.naa;
    // Raskest først. På slideren går det nærmeste svaret foran det raskeste.
    const unna = (x) => (n.slider ? avstand(x.valg, n.fasit) : 0);
    const raskest = (riktig) => [...n.svar].filter(([id, x]) => x.riktig === riktig && this.spillere.has(id)).sort((a, b) => unna(a[1]) - unna(b[1]) || a[1].ms - b[1].ms).map(([id]) => this.spillere.get(id));
    const rette = raskest(true);
    const gale = raskest(false);
    n.vinner = rette[0] ?? null;
    const best = rette.length ? unna(n.svar.get(rette[0].id)) : 0;
    const treff = !n.slider ? 'riktig' : best ? 'naer' : 'blink';
    if (rette.length) this.reager(treff, rette[0], n.slider && tallTekst(best, n.slider.enhet));
    else if (gale.length) this.reager('feil', gale[Math.floor(Math.random() * gale.length)]);
    else this.reager('ingen');
    for (const s of this.spillere.values()) {
      const x = n.svar.get(s.id) ?? { nr: this.nr, valg: null, svar: null, riktig: false, ms: 0, sek: 0, poeng: 0 };
      // Streak: fra det fjerde riktige på rad gir hvert riktige svar litt ekstra. Feil eller ingen svar nullstiller.
      const { rekkeFra, rekkeBonus } = this.regler;
      s.brutt = !x.riktig && s.rekke >= rekkeFra ? s.rekke : 0;
      s.rekke = x.riktig ? s.rekke + 1 : 0;
      x.rekke = s.rekke;
      x.bonus = x.riktig && s.rekke > rekkeFra ? rekkeBonus : 0;
      x.poeng += x.bonus;
      s.poeng += x.poeng;
      s.historikk.push(x);
      // Hvert lag får sin egen reaksjon på mobilen.
      s.mobil = trekkReaksjon(this.temaId, x.valg === null ? 'ingen' : !x.riktig ? 'feil' : !n.slider || s === n.vinner ? treff : 'delvis').mobil;
    }
    this.gaaTil('fasit');
  }

  // Vertens «videre»-knapp. Skjermen sender med hvor den tror spillet er, så et
  // dobbelttrykk eller en treg TV ikke hopper over noe.
  videre(fase, nr) {
    if (fase !== this.fase || nr !== this.nr) return;
    const ferdig = this.nr >= this.ko.length;
    if (this.jeopardy) this.jeopardy.videre();
    else if (this.fase === 'svar') this.avslor();
    else if (this.fase === 'fasit') {
      if (ferdig) this.tilTavle('slutt');
      else if (this.ko[this.nr].kategori !== this.naa.kategori) this.tilTavle('tavle');
      else this.nyttSporsmal();
    } else if (this.fase === 'tavle') this.nyKategori();
    else if (this.fase === 'slutt') this.nullstill();
    this.meld();
  }

  tilTavle(fase) {
    this.reaksjon = null;
    this.sistTekst = trekkReaksjon(this.temaId, 'sist').topp;
    this.gaaTil(fase);
  }

  // Gamemasteren kan rette opp urett, eller skape den.
  justerPoeng(nr, endring) {
    const s = [...this.spillere.values()].find((x) => x.nr === nr);
    if (!s || !Number.isInteger(endring) || Math.abs(endring) > 1000) return;
    s.poeng += endring;
    this.meld();
  }

  get temaId() {
    return this.tema ?? FORSTE_TEMA;
  }

  // Gjelder på alle skjermene med en gang, og beholdes til neste runde.
  settUtseende({ tema, navn }) {
    if (tema !== undefined) {
      if (typeof tema !== 'string' || !Object.hasOwn(TEMAER, tema)) throw new Error('Det designet finnes ikke.');
      this.tema = tema;
    }
    if (navn !== undefined) this.quiznavn = rensNavn(navn, MAKS_QUIZNAVN);
    this.tema ??= FORSTE_TEMA;
    this.meld();
  }

  settLyd(paa) {
    this.lyd = paa === true;
    this.meld();
  }

  avbryt() {
    this.nullstill();
    this.meld();
  }

  meld() {
    this.vedEndring();
  }

  // ---- det skjermene får se ----
  tavle() {
    const sortert = [...this.spillere.values()].sort((a, b) => b.poeng - a.poeng || a.nr - b.nr);
    const lavest = sortert.at(-1)?.poeng;
    const skille = sortert.length > 1 && sortert[0].poeng !== lavest;
    return sortert.map((s) => ({
      nr: s.nr,
      navn: s.navn,
      figur: s.figur,
      lydnr: s.lydnr,
      laglyd: this.lyder[s.lydnr],
      poeng: s.poeng,
      plass: 1 + sortert.filter((x) => x.poeng > s.poeng).length,
      sist: skille && s.poeng === lavest,
      paa: s.paa > 0,
      svart: !!this.naa?.svar.has(s.id),
      ...(this.jeopardy && { svarer: this.naa?.svarer === s.id, velger: this.jeopardy.velger === s.id }),
      ...(this.fase === 'fasit' && { fikk: this.naa.svar.get(s.id)?.poeng ?? 0 }),
      ...(!this.jeopardy && { rekke: s.rekke ?? 0 }),
      ...(!this.jeopardy && this.fase === 'fasit' && { bonus: this.naa.svar.get(s.id)?.bonus ?? 0, brutt: s.brutt ?? 0 }),
    }));
  }

  visning(id, gm = false) {
    const n = this.naa;
    const fasit = this.fase === 'fasit';
    const tavle = this.tavle();
    const ut = {
      fase: this.fase,
      nr: this.nr,
      antall: this.ko.length,
      igjenMs: this.frist ? Math.max(0, this.frist - Date.now()) : null,
      reaksjon: this.reaksjon,
      tavle,
      sistTekst: this.sistTekst,
      regel: this.poengregel,
      feil: this.regler.feil,
      rekkeregel: { fra: this.regler.rekkeFra, bonus: this.regler.rekkeBonus },
      lyd: this.lyd,
      quiz: { tema: this.temaId, navn: this.quiznavn || TEMAER[this.temaId].quiz },
    };
    if (gm) {
      Object.assign(ut.quiz, { eget: this.quiznavn, valgt: this.tema !== null });
      ut.kategorier = this.kategorier;
      ut.historikk = Object.fromEntries([...this.spillere.values()].map((s) => [s.nr, s.historikk]));
    }
    if (this.fase === 'kategori') {
      const navn = this.ko[this.nr].kategori;
      const alle = this.kategorier;
      ut.kategori = { navn, nr: alle.indexOf(navn) + 1, antall: alle.length };
    }
    if (n && !['lobby', 'kategori', 'tavle', 'slutt'].includes(this.fase)) {
      ut.sporsmal = {
        tema: n.kategori,
        tekst: n.sporsmal,
        alternativer: n.alternativer,
        slider: n.slider,
        antallSvart: n.svar.size,
        bruktMs: this.fase === 'svar' ? Date.now() - n.aapnet : 0,
      };
      // Bare gamemasteren får fasiten før den skal vises.
      if (gm || fasit) Object.assign(ut.sporsmal, { fasit: n.fasit, fakta: n.fakta ?? '' });
      if (fasit) {
        const lag = (pid) => { const s = this.spillere.get(pid); return { navn: s.navn, figur: s.figur }; };
        if (n.slider) ut.sporsmal.gjettet = [...n.svar].filter(([pid]) => this.spillere.has(pid)).sort((a, b) => avstand(a[1].valg, n.fasit) - avstand(b[1].valg, n.fasit)).map(([pid, x]) => ({ ...lag(pid), valg: x.valg }));
        ut.sporsmal.valgt = n.alternativer.map((_, i) => [...n.svar]
          .filter(([pid, x]) => x.valg === i && this.spillere.has(pid))
          .map(([pid]) => lag(pid)));
        ut.sporsmal.vinner = n.vinner && { navn: n.vinner.navn, poeng: n.svar.get(n.vinner.id).poeng };
      }
      if (gm) ut.svarNaa = Object.fromEntries([...n.svar].filter(([pid]) => this.spillere.has(pid)).map(([pid, x]) => [this.spillere.get(pid).nr, x]));
    }
    if (id) {
      if (this.fase === 'lobby') ut.antallLyder = this.lyder.length;
      const s = this.spillere.get(id);
      const x = n?.svar.get(id);
      ut.meg = s && {
        ...tavle.find((t) => t.nr === s.nr),
        valg: x?.valg ?? null,
        ...(fasit && { riktig: !!x?.riktig, mobil: s.mobil }),
      };
    }
    this.jeopardy?.visning(ut, id, gm);
    return ut;
  }
}
