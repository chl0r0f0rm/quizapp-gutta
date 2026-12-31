// Spillreglene. Serveren eier klokka, poengene og fasiten; skjermene bare viser.
import { trekkReaksjon } from './reaksjoner.mjs';
import { avstand, erSlider, finnSteg, naerhet, paaSkalaen, rekkebonus, tallTekst, verdi } from '../public/poengregel.js';
import { ANTALL_LAGLYDER } from '../public/lyd.js';
import { Jeopardy, tilBrett, trekkRuter } from './jeopardy.mjs';
import { Bondesjakk, sjakkKo } from './bondesjakk.mjs';
import { SisteLag } from './sistelag.mjs';
import { Bloff, kanBloffes } from './bloff.mjs';
import { Hvem } from './hvem.mjs';
import { Tegn } from './tegn.mjs';
import { BRETT, FLEST, PLASS } from '../public/moduser.js';
import { ORDVALG, velgOrd } from '../public/ord.js';
import { TIDER, rensTid } from '../public/tider.js';
import { TEMAER, FORSTE_TEMA, MAKS_QUIZNAVN, passer, vanligeAv } from '../public/temaer.js';

// Klokkene heter det samme som i tider.js, med Ms bak.
const iMs = (tider) => Object.fromEntries(Object.entries(tider).map(([navn, sek]) => [`${navn}Ms`, Math.round(sek * 1000)]));

export const REGLER = {
  maks: 150, // riktig svar med en gang
  minst: 50, // riktig svar i siste liten
  feil: 0,
  rekkeFra: 3, // så mange riktige på rad før bonusen begynner (bare vanlig quiz)
  rekkeBonus: 10, // bonusen starter her og øker like mye for hvert riktige svar, til laget bommer
  rekkeMaks: 100, // men aldri mer enn dette per spørsmål
  ...iMs(Object.fromEntries(Object.entries(TIDER).map(([navn, x]) => [navn, x.vanlig]))), // lesMs, svarMs og så videre
  naadeMs: 8000, // så lenge regnes et lag som med etter at det mistet nettet
  antall: 20, // spørsmål per runde
  kategorier: 4, // tilfeldige kategorier per runde
  maksNavn: 14,
};

// Formene som ikke er vanlig quiz, Jeopardy eller Bondesjakk. Standard er liv, runder, eller ganger hvert lag tegner.
const MODUSER = {
  overlev: { navn: 'Siste {lag|spiller} står', lag: 2, standard: 3, maks: 9 },
  bloff: { navn: 'Bløffen', lag: 3, standard: 8, maks: 20 },
  hvem: { navn: 'Hvem i rommet', lag: 3, standard: 10, maks: 30 },
  tegn: { navn: 'Tegn og gjett', lag: 2, standard: 1, maks: 5 },
};
const MAKS_BLANDET = 60; // så mange spørsmål trekkes til Siste lag står. Det holder lenge.

const MAKS_KOLONNER = 6; // så mange kategorier får plass på brettet i Jeopardy

// Alle figurer i alle design, så ingen mister figuren sin når designet byttes.
// Kaster når temaet eller ordet ikke finnes. Brukes også når rommet lages, før det er en quiz å endre.
export function rensUtseende({ tema, navn, ord }) {
  if (ord !== undefined && !ORDVALG.includes(ord)) throw new Error('Velg spillere eller lag.');
  if (tema !== undefined && (typeof tema !== 'string' || !Object.hasOwn(TEMAER, tema))) throw new Error('Det temaet finnes ikke.');
  return { tema, navn: navn === undefined ? undefined : rensNavn(navn, MAKS_QUIZNAVN), ord };
}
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
// fast er en quiz gamemaster har satt sammen selv. Da brukes kategoriene som de står.
function trekkKategorier(alle, n, { onsket, forrige, brukt, fast }) {
  if (fast) return alle.slice(0, n);
  const harNye = (k) => k.sporsmal.some((s) => s.egen && !brukt.has(s.sporsmal));
  const kort = stokk(alle).sort((a, b) => harNye(b) - harNye(a) || forrige.has(a.kategori) - forrige.has(b.kategori));
  const vanlige = kort.filter((k) => k.vanlig).slice(0, onsket ?? vanligeAv(n));
  const sesong = kort.filter((k) => !k.vanlig).slice(0, Math.max(0, n - vanlige.length));
  const valgt = stokk([...new Set([...vanlige, ...sesong, ...kort])].slice(0, n)); // kort fyller på hvis en av delene er for liten
  forrige.clear();
  for (const k of valgt) forrige.add(k.kategori);
  return valgt;
}

// Kategoriene med disse navnene, i samme rekkefølge.
export function iRekkefolge(alle, navn) {
  const valgt = [...new Set(navn)].map((n) => alle.find((k) => k.kategori === n)).filter(Boolean);
  if (!valgt.length) throw new Error('Ingen av kategoriene i den egne quizen finnes lenger. Velg en annen quiz.');
  return valgt;
}

// Fordeler spørsmålene jevnt på kategoriene. Spørsmål som alt er brukt kommer sist i køen, og egne går foran.
export function trekkRunde(alle, { antall, kategorier, vanlige: onsket, forrige = new Set(), brukt = new Set(), fast = false }) {
  const n = Math.max(1, Math.min(kategorier, alle.length, antall));
  const valgt = trekkKategorier(alle, n, { onsket, forrige, brukt, fast });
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
export function trekkBrett(alle, { kategorier, vanlige: onsket, skriv, forrige = new Set(), brukt = new Set(), fast = false }) {
  const mulige = alle.filter((k) => tilBrett(k, skriv));
  const n = Math.max(1, Math.min(kategorier, mulige.length, MAKS_KOLONNER));
  return trekkKategorier(mulige, n, { onsket, forrige, brukt, fast }).map((k) => ({ navn: k.kategori, ruter: trekkRuter(k, skriv, brukt) }));
}

// Bondesjakk: side × side ruter med hver sin kategori.
export function trekkSjakk(alle, { side = 3, vanlige: onsket, skriv, forrige = new Set(), brukt = new Set(), fast = false }) {
  const mulige = alle.filter((k) => tilBrett(k, skriv));
  const antall = side * side;
  if (mulige.length < antall) throw new Error(`Brettet trenger ${antall} kategorier med nok spørsmål, og det finnes bare ${mulige.length}. Velg et mindre brett.`);
  return trekkKategorier(mulige, antall, { onsket, forrige, brukt, fast }).map((k) => ({ navn: k.kategori, ko: sjakkKo(k, skriv, brukt), neste: 0 }));
}

// Siste lag står og Bløffen: spørsmål fra alle de valgte kategoriene om hverandre. De som er brukt, kommer sist.
// Spørsmålene merkes som brukt først når de vises, for det er ikke sikkert at alle trengs.
export function trekkBlandet(alle, { antall, kategorier, vanlige: onsket, med = () => true, forrige = new Set(), brukt = new Set() }) {
  const mulige = alle.map((k) => ({ ...k, sporsmal: k.sporsmal.filter(med) })).filter((k) => k.sporsmal.length);
  const bunker = trekkKategorier(mulige, Math.min(kategorier, mulige.length), { onsket, forrige, brukt })
    .map((k) => stokk(k.sporsmal).sort((a, b) => brukt.has(a.sporsmal) - brukt.has(b.sporsmal) || !!b.egen - !!a.egen).map((s) => ({ ...s, kategori: k.kategori })));
  const ko = [];
  while (ko.length < antall && bunker.some((b) => b.length)) for (const b of stokk(bunker)) if (b.length) ko.push(b.shift());
  return ko.sort((a, b) => brukt.has(a.sporsmal) - brukt.has(b.sporsmal)).slice(0, antall);
}

export class Spill {
  // egneLyder er filnavnene i team_sounds. vedTelling får det som skal i statistikken, se tell().
  constructor({ hentSporsmal, vedEndring, vedTelling = () => {}, egneLyder = [], regler = {} }) {
    this.hentSporsmal = hentSporsmal;
    // Lagene ser bare «Lyd 1», «Lyd 2» og så videre: plassen i denne listen. Vertens egne filer først,
    // så numrene til de innebygde lydene i lyd.js.
    this.lyder = [...egneLyder, ...Array(ANTALL_LAGLYDER).keys()];
    this.vedEndring = vedEndring;
    this.vedTelling = vedTelling;
    this.vanligeRegler = { ...REGLER, ...regler };
    this.regler = this.vanligeRegler; // med tidene gamemaster har valgt, fra start()
    this.spillere = new Map();
    this.nesteNr = 1;
    this.brukt = new Set(); // huskes mellom rundene så lenge serveren går
    this.forrigeKategorier = new Set();
    this.lyd = false;
    this.auto = false; // klassisk quiz går videre av seg selv, uten gamemaster
    this.ordvalg = ORDVALG[0];
    this.v = 0; // teller hver endring, så skjermene merker at de har gått glipp av noe
    this.runde = 0; // teller hvert spørsmål som stilles, også når et blir spilt på nytt. Brukes aldri om igjen.
    this.tema = null; // null til gamemaster har valgt
    this.quiznavn = ''; // tomt: navnet som hører til designet
    this.nullstill();
  }

  nullstill() {
    clearTimeout(this.klokke);
    this.fase = 'lobby';
    this.jeopardy = null; // satt mens en runde Jeopardy er i gang
    this.modus = null; // satt i Siste lag står, Bløffen, Hvem i rommet og Tegn og gjett
    this.frist = 0;
    this.utlop = null;
    this.bilder = []; // slik det sto rett før hvert spørsmål, se taBilde()
    this.vist = new Set(); // spørsmålene lagene har sett i denne quizen
    this.telt = { runde: 0, deltakere: new Set(), ferdig: false }; // det som alt er med i statistikken, se tell()
    this.ko = [];
    this.nr = 0;
    this.naa = null;
    this.reaksjon = null;
    this.sistTekst = null;
    this.reaksjonNr ??= 0;
  }

  // Spillformen som er i gang.
  get form() { return this.modus?.form ?? (this.jeopardy instanceof Bondesjakk ? 'bondesjakk' : this.jeopardy ? 'jeopardy' : 'klassisk'); }

  // Går quizen av seg selv akkurat nå? Gjelder bare klassisk quiz.
  get automatisk() { return this.auto && this.form === 'klassisk'; }

  // ---- spillere ----
  bliMed(navn, figur) {
    navn = rensNavn(navn, this.regler.maksNavn);
    if (!navn) throw new Error('Du må skrive et navn.');
    if (this.spillere.size >= (this.fase === 'lobby' ? FLEST : PLASS[this.form])) throw new Error('Det er fullt rundt bordet.');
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
      paa: 0, // åpne forbindelser
      sist: Date.now(), // sist vi hørte fra laget
    };
    this.spillere.set(s.id, s);
    this.sjekkSenere(s);
    this.modus?.nyttLag?.(s);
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
    if (!s) throw new Error('{Dere|Du} er ikke med lenger.');
    if (this.fase !== 'lobby') throw new Error('Quizen har startet. Da får {dere|du} leve med lyden.');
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
    this.modus?.fjernet?.(s.id);
    this.sjekkAlleHarSvart();
    this.meld();
  }

  koble(id, delta) {
    const s = this.spillere.get(id);
    if (!s) return;
    s.paa = Math.max(0, s.paa + delta);
    s.sist = Date.now();
    if (!s.paa) this.sjekkSenere(s);
    this.meld();
  }

  // Et lag som blunker ut et øyeblikk, er fortsatt med. Ellers kunne spørsmålet blitt avsluttet før det fikk svart.
  paa(s) {
    return s.paa > 0 || Date.now() - s.sist < this.regler.naadeMs;
  }

  // Har laget ikke kommet tilbake når tida er gått, skal ikke resten måtte vente på det.
  sjekkSenere(s) {
    clearTimeout(s.glem);
    s.glem = setTimeout(() => {
      if (s.paa || !this.spillere.has(s.id)) return;
      if (this.paa(s)) return this.sjekkSenere(s);
      this.sjekkAlleHarSvart();
      this.meld();
    }, this.regler.naadeMs + 20);
  }

  // Laget sendte noe, så det er her selv om strømmen er nede.
  livstegn(id) {
    const s = this.spillere.get(id);
    if (!s) return;
    const varMed = this.paa(s);
    s.sist = Date.now();
    if (!s.paa) this.sjekkSenere(s);
    if (!varMed) this.meld();
  }

  // ---- spillets gang ----
  gaaTil(fase, ms, deretter) {
    clearTimeout(this.klokke);
    this.fase = fase;
    this.frist = ms ? Date.now() + ms : 0;
    this.utlop = ms ? deretter : null;
    if (ms) this.klokke = setTimeout(() => this.tidaErUte(), ms);
    this.tell();
  }

  // Et spørsmål teller når fasiten vises, og quizen fra den første fasiten. Da regnes ikke en quiz som avbrytes med en gang.
  // Fasiten kan vises to ganger for samme spørsmål, og resultatet to ganger for samme quiz.
  tell() {
    const { telt, form } = this;
    if (this.fase === 'slutt' && telt.deltakere.size && !telt.ferdig) {
      telt.ferdig = true;
      this.vedTelling({ form, ferdig: true });
    }
    if (this.fase !== 'fasit' || telt.runde === this.runde || !this.spillere.size) return;
    telt.runde = this.runde;
    const kjente = telt.deltakere.size;
    for (const id of this.spillere.keys()) telt.deltakere.add(id);
    const n = this.naa; // null i formene uten vanlige spørsmål
    const svar = n && [...n.svar.values()];
    this.vedTelling({
      form,
      tema: this.temaId,
      forste: !kjente,
      nye: telt.deltakere.size - kjente,
      deltakere: telt.deltakere.size,
      sporsmal: n && { tekst: n.sporsmal, egen: !!n.egen, svar: svar.length, riktige: svar.filter((x) => x.riktig).length },
    });
  }

  tidaErUte() {
    const deretter = this.utlop;
    if (!deretter) return;
    clearTimeout(this.klokke);
    this.utlop = null;
    try { deretter(); } catch (e) { console.error('Feil da tida gikk ut:', e); }
    this.meld();
  }

  // Skulle klokka ha stoppet på serveren, går spillet videre når noen gir lyd fra seg.
  sjekkKlokka() {
    if (this.utlop && Date.now() > this.frist + 1000) this.tidaErUte();
  }

  // ---- spill på nytt ----
  // Kalles rett før hvert spørsmål. form er det spillformen selv må huske.
  taBilde(form = null) {
    this.runde++;
    this.bilder.push({
      nr: this.nr,
      form,
      tekst: '',
      lag: new Map([...this.spillere.values()].map((s) => [s.id, { poeng: s.poeng, historikk: [...s.historikk], rekke: s.rekke, brutt: s.brutt, liv: s.liv, ut: s.ut }])),
    });
    return this.bilder.at(-1);
  }

  // Går tilbake til før et spørsmål og stiller et nytt i stedet. steg: 0 er det siste spørsmålet, 1 det før.
  paaNytt(steg, runde) {
    if (runde !== this.runde) throw new Error('Spillet hadde gått videre. Se hvilket spørsmål dere er på, og prøv igjen.');
    const i = this.bilder.length - 1 - steg;
    const bilde = [0, 1].includes(steg) ? this.bilder[i] : null;
    if (!bilde) throw new Error('Det er ikke noe spørsmål å spille på nytt.');
    this.bilder.length = i;
    for (const s of this.spillere.values()) {
      // Lag som kom til etterpå, begynner på null.
      Object.assign(s, bilde.lag.get(s.id) ?? { poeng: 0, historikk: [], rekke: 0, brutt: 0, ut: null, liv: s.liv && Math.max(1, s.liv) });
    }
    this.nr = bilde.nr;
    this.naa = null;
    this.reaksjon = null;
    const form = this.jeopardy ?? this.modus;
    if (form?.paaNytt) form.paaNytt(bilde.form);
    else {
      this.byttViste();
      this.nyttSporsmal();
    }
    this.meld();
  }

  // Bytter ut spørsmålene lagene alt har sett, blant dem som står for tur.
  byttViste(med) {
    this.ko = this.ko.map((s, i) => (i >= this.nr && this.vist.has(s.sporsmal) ? this.ferskt(s, med) : s));
  }

  // Et nytt spørsmål i samme kategori, helst like vanskelig og ikke brukt tidligere i kveld.
  ferskt(gammelt, med = () => true) {
    const iBruk = new Set((this.jeopardy?.brett.flatMap((k) => k.ruter ?? k.ko) ?? this.ko).map((s) => s.sporsmal));
    const alle = this.hentSporsmal().filter((k) => passer(k, this.temaId));
    const nivaa = (s) => Math.abs((s.niva ?? 3) - (gammelt.niva ?? 3));
    const finn = (kategorier) => stokk(kategorier.flatMap((k) => k.sporsmal))
      .filter((s) => med(s) && !this.vist.has(s.sporsmal) && !iBruk.has(s.sporsmal))
      .sort((a, b) => this.brukt.has(a.sporsmal) - this.brukt.has(b.sporsmal) || nivaa(a) - nivaa(b))[0];
    // En egen quiz kan ha kategorier fra en annen sesong enn designet.
    const nytt = finn(this.hentSporsmal().filter((k) => k.kategori === gammelt.kategori)) ?? finn(alle) ?? gammelt;
    this.brukt.add(nytt.sporsmal);
    return { ...nytt, kategori: gammelt.kategori };
  }

  // Tekst med «lag» eller «spillere», etter hva gamemaster har valgt.
  si(tekst) { return velgOrd(tekst, this.ordvalg); }

  trekk(type, navn, unna) {
    const r = trekkReaksjon(this.temaId, type, navn, unna);
    return { ...r, ...(r.mobil && { mobil: this.si(r.mobil) }) };
  }

  reager(type, lag, unna) {
    this.reaksjon = { ...this.trekk(type, lag?.navn, unna), lag: lag?.nr ?? null, nr: ++this.reaksjonNr };
  }

  stokk(liste) { return stokk(liste); }
  rens(v, maks) { return rensNavn(v, maks); }

  // jeopardy er null for en vanlig quiz, ellers { skriv, form }, der form er 'jeopardy' eller 'bondesjakk'.
  // Bondesjakk har også side (ruter bortover) og rad (så mange på rad som vinner).
  // modus er en av nøklene i MODUSER. Da er antall liv, runder, eller ganger hvert lag tegner.
  // tider er sekundene gamemaster har valgt, { les: 5, svar: 30 }. De gjelder bare denne runden.
  // egen er navnene på kategoriene i en quiz gamemaster har satt sammen selv, i rekkefølge. Bare for klassisk, Jeopardy og Bondesjakk.
  start(antall, kategorier, vanlige, jeopardy = null, modus = null, tider = null, egen = null) {
    if (this.fase !== 'lobby') return;
    if (!this.spillere.size) throw new Error('Ingen har blitt med ennå.');
    const m = modus === null ? null : Object.hasOwn(MODUSER, modus) ? MODUSER[modus] : undefined;
    if (m === undefined) throw new Error('Den spillformen finnes ikke.');
    if (m && this.spillere.size < m.lag) throw new Error(`${m.navn} trenger minst ${m.lag === 2 ? 'to' : 'tre'} {lag|spillere}.`);
    const plass = PLASS[modus ?? (!jeopardy ? 'klassisk' : jeopardy.form === 'bondesjakk' ? 'bondesjakk' : 'jeopardy')];
    if (this.spillere.size > plass) throw new Error(`Denne spillformen tar høyst ${plass} {lag|spillere}, og dere er ${this.spillere.size}. Velg klassisk quiz eller Siste {lag|spiller} står, eller fjern noen.`);
    // Det gamemaster har valgt selv, er med uansett hvilken sesong designet hører til.
    const fast = !m && Array.isArray(egen);
    const alle = fast ? iRekkefolge(this.hentSporsmal(), egen) : this.hentSporsmal().filter((k) => passer(k, this.temaId));
    const egne = Object.keys(TIDER).filter((navn) => typeof tider?.[navn] === 'number');
    this.regler = { ...this.vanligeRegler, ...iMs(Object.fromEntries(egne.map((navn) => [navn, rensTid(navn, tider[navn])]))) };
    const tall = (v, ellers) => (Number.isInteger(v) && v > 0 ? v : ellers);
    for (const s of this.spillere.values()) { s.poeng = 0; s.historikk = []; s.rekke = 0; s.brutt = 0; s.liv = undefined; s.ut = null; }
    const valg = {
      fast,
      antall: tall(antall, this.regler.antall),
      kategorier: fast ? alle.length : tall(kategorier, this.regler.kategorier),
      vanlige: Number.isInteger(vanlige) && vanlige >= 0 ? vanlige : undefined,
      forrige: this.forrigeKategorier,
      brukt: this.brukt,
    };
    this.nr = 0;
    if (m) {
      const mengde = Math.min(m.maks, tall(antall, m.standard));
      if (modus === 'hvem') this.modus = new Hvem(this, mengde);
      else if (modus === 'tegn') this.modus = new Tegn(this, mengde);
      else if (modus === 'bloff') {
        this.ko = trekkBlandet(alle, { ...valg, antall: mengde, med: kanBloffes });
        this.modus = new Bloff(this, mengde);
      } else {
        this.ko = trekkBlandet(alle, { ...valg, antall: MAKS_BLANDET });
        this.modus = new SisteLag(this, mengde);
        this.nyttSporsmal();
      }
      return this.meld();
    }
    if (jeopardy) {
      const skriv = jeopardy.skriv === true;
      if (jeopardy.form === 'bondesjakk') {
        const side = BRETT.includes(jeopardy.side) ? jeopardy.side : BRETT[0];
        const ruter = trekkSjakk(alle, { ...valg, side, skriv });
        this.ko = [];
        this.jeopardy = new Bondesjakk(this, ruter, skriv, side > 3 && jeopardy.rad === 4 ? 4 : 3);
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
    const bilde = this.taBilde();
    const s = this.ko[this.nr++];
    bilde.tekst = s.sporsmal;
    this.brukt.add(s.sporsmal);
    this.vist.add(s.sporsmal);
    this.modus?.nyttSporsmal();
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
    this.modus?.aapnet();
    this.gaaTil('svar', this.svarMs, () => this.avslor());
  }

  get svarMs() {
    return this.modus?.svarMs ?? this.regler.svarMs;
  }

  get rekkeregel() {
    return { fra: this.regler.rekkeFra, bonus: this.regler.rekkeBonus, maks: this.regler.rekkeMaks };
  }

  get poengregel() {
    return { maks: this.regler.maks, minst: this.regler.minst, fullMs: this.svarMs };
  }

  // Hvert lag får ett svar. Poengene holdes tilbake til fasiten vises, så tavla ikke røper noe.
  svar(id, valg, tekst) {
    if (this.jeopardy) return this.jeopardy.svar(id, valg, tekst);
    if (this.modus && !this.naa) return this.modus.svar(id, valg, tekst);
    const s = this.spillere.get(id);
    const n = this.naa;
    if (!s || this.fase !== 'svar' || n.svar.has(id) || s.liv === 0) return false;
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
    if (this.modus && !this.naa) return this.modus.sjekk();
    if (this.fase !== 'svar' || !this.naa.svar.size) return;
    const aktive = [...this.spillere.values()].filter((s) => this.paa(s) && s.liv !== 0);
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
      if (s.liv === 0) continue; // spøkelsene i Siste lag står er ikke med
      const x = n.svar.get(s.id) ?? { nr: this.nr, valg: null, svar: null, riktig: false, ms: 0, sek: 0, poeng: 0 };
      // Streak: fra det tredje riktige på rad gir hvert riktige svar stadig mer ekstra. Feil eller ingen svar nullstiller.
      const regel = this.modus ? { ...this.rekkeregel, fra: Infinity } : this.rekkeregel;
      s.brutt = !x.riktig && s.rekke >= regel.fra ? s.rekke : 0;
      s.rekke = x.riktig ? s.rekke + 1 : 0;
      x.rekke = s.rekke;
      x.bonus = x.riktig ? rekkebonus(regel, s.rekke) : 0;
      x.poeng += x.bonus;
      s.poeng += x.poeng;
      s.historikk.push(x);
      // Hvert lag får sin egen reaksjon på mobilen.
      s.mobil = this.trekk(x.valg === null ? 'ingen' : !x.riktig ? 'feil' : !n.slider || s === n.vinner ? treff : 'delvis').mobil;
    }
    this.modus?.etterFasit(n.svar);
    this.vis('fasit');
  }

  // Fasiten og poengtavla står til gamemaster går videre, eller til tida er ute når quizen går av seg selv.
  // Vinneren har ingen klokke og blir stående.
  vis(fase) {
    this.gaaTil(fase, this.automatisk ? this.regler[`${fase}Ms`] : 0, () => this.neste());
  }

  // Kan slås av og på midt i quizen.
  settAuto(paa) {
    this.auto = paa === true;
    if (this.form === 'klassisk' && ['fasit', 'tavle'].includes(this.fase)) this.vis(this.fase);
    this.meld();
  }

  // Videre fra fasiten eller poengtavla.
  neste() {
    if (this.fase === 'tavle') this.nyKategori();
    else if (this.modus?.ferdig ?? this.nr >= this.ko.length) this.tilTavle('slutt');
    else if (!this.modus && this.ko[this.nr].kategori !== this.naa.kategori) this.tilTavle('tavle');
    else this.nyttSporsmal();
  }

  // Vertens «videre»-knapp. Skjermen sender med hvor den tror spillet er, så et
  // dobbelttrykk eller en treg TV ikke hopper over noe.
  videre(fase, nr) {
    if (fase !== this.fase || nr !== this.nr) return false;
    if (this.jeopardy) this.jeopardy.videre();
    else if (this.modus && !this.naa) this.modus.videre();
    else if (this.fase === 'svar') this.avslor();
    else if (this.fase === 'fasit' || this.fase === 'tavle') this.neste();
    else if (this.fase === 'slutt') this.nullstill();
    this.meld();
    return true;
  }

  tilTavle(fase) {
    this.reaksjon = null;
    this.sistTekst = this.trekk('sist').topp;
    this.vis(fase);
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
  settUtseende(valg) {
    const { tema, navn, ord } = rensUtseende(valg);
    if (ord !== undefined) this.ordvalg = ord;
    if (navn !== undefined) this.quiznavn = navn;
    this.tema = tema ?? this.tema ?? FORSTE_TEMA;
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
    this.v++;
    this.delt = this.tavle(); // lik for alle skjermene, så den regnes ut bare én gang
    try { this.vedEndring(); } finally { this.delt = null; }
  }

  // ---- det skjermene får se ----
  get utseende() { return { tema: this.temaId, navn: this.quiznavn || TEMAER[this.temaId].quiz, ord: this.ordvalg }; }

  tavle() {
    const foran = (a, b) => this.modus?.sammenlign?.(a, b) ?? b.poeng - a.poeng;
    const sortert = [...this.spillere.values()].sort((a, b) => foran(a, b) || a.nr - b.nr);
    const lavest = sortert.at(-1);
    const skille = sortert.length > 1 && foran(sortert[0], lavest) !== 0;
    return sortert.map((s) => ({
      nr: s.nr,
      navn: s.navn,
      figur: s.figur,
      lydnr: s.lydnr,
      laglyd: this.lyder[s.lydnr],
      poeng: s.poeng,
      plass: 1 + sortert.filter((x) => foran(x, s) < 0).length,
      sist: skille && foran(s, lavest) === 0,
      paa: this.paa(s),
      svart: this.naa ? this.naa.svar.has(s.id) : !!this.modus?.levert?.(s.id),
      ...(s.liv !== undefined && { liv: s.liv, ut: s.ut }),
      ...(this.jeopardy && { svarer: this.naa?.svarer === s.id, velger: this.jeopardy.velger === s.id }),
      ...(this.fase === 'fasit' && { fikk: (this.naa ? this.naa.svar.get(s.id)?.poeng : this.modus.poeng.get(s.id)) ?? 0 }),
      ...(!this.jeopardy && { rekke: this.modus ? 0 : s.rekke ?? 0 }),
      ...(!this.jeopardy && this.naa && this.fase === 'fasit' && { bonus: this.naa.svar.get(s.id)?.bonus ?? 0, brutt: s.brutt ?? 0 }),
    }));
  }

  // Mobilene får bare det de viser. Med 60 mobiler blir det ellers mye trafikk for hvert svar.
  slank(ut) {
    const m = ut.modus?.form;
    if (this.fase === 'lobby') ut.tavle = ut.tavle.map((s) => ({ lydnr: s.lydnr })); // lydene som er tatt
    else if (m === 'hvem' || (m === 'overlev' && ut.meg?.liv === 0)) ut.tavle = ut.tavle.map(({ nr, navn, figur, liv, svart }) => ({ nr, navn, figur, liv, svart })); // de man kan velge
    else ut.tavle = [];
    if (ut.sporsmal) { delete ut.sporsmal.gjettet; delete ut.sporsmal.valgt; }
  }

  visning(id, gm = false) {
    const n = this.naa;
    const fasit = this.fase === 'fasit';
    const serFasit = fasit || (gm && !this.automatisk); // går quizen av seg selv, kan gamemaster være med og spille
    const tavle = this.delt ?? this.tavle();
    const ut = {
      fase: this.fase,
      nr: this.nr,
      v: this.v,
      runde: this.runde,
      antall: this.modus?.form === 'overlev' ? null : this.modus?.antall ?? this.ko.length,
      igjenMs: this.frist ? Math.max(0, this.frist - Date.now()) : null,
      reaksjon: this.reaksjon,
      tavle,
      sistTekst: this.sistTekst,
      regel: this.poengregel,
      feil: this.regler.feil,
      rekkeregel: this.rekkeregel,
      lyd: this.lyd,
      quiz: this.utseende,
    };
    if (gm) {
      Object.assign(ut.quiz, { eget: this.quiznavn, valgt: this.tema !== null });
      ut.auto = this.auto;
      ut.kategorier = this.kategorier;
      ut.tilbake = this.bilder.slice(-2).reverse().map((b) => ({ nr: b.nr + 1, tekst: b.tekst })); // det siste spørsmålet først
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
      if (serFasit) Object.assign(ut.sporsmal, { fasit: n.fasit, fakta: n.fakta ?? '' });
      if (fasit) {
        const lag = (pid) => { const s = this.spillere.get(pid); return { navn: s.navn, figur: s.figur }; };
        if (n.slider) ut.sporsmal.gjettet = [...n.svar].filter(([pid]) => this.spillere.has(pid)).sort((a, b) => avstand(a[1].valg, n.fasit) - avstand(b[1].valg, n.fasit)).map(([pid, x]) => ({ ...lag(pid), valg: x.valg }));
        ut.sporsmal.valgt = n.alternativer.map((_, i) => [...n.svar]
          .filter(([pid, x]) => x.valg === i && this.spillere.has(pid))
          .map(([pid]) => lag(pid)));
        ut.sporsmal.vinner = n.vinner && { navn: n.vinner.navn, poeng: n.svar.get(n.vinner.id).poeng };
      }
      if (gm && serFasit) ut.svarNaa = Object.fromEntries([...n.svar].filter(([pid]) => this.spillere.has(pid)).map(([pid, x]) => [this.spillere.get(pid).nr, x]));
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
    this.modus?.visning(ut, id, gm);
    if (id) this.slank(ut);
    return ut;
  }
}
