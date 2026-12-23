// Siste lag står: en vanlig quiz der hvert lag har noen få liv. Feil svar eller ikke noe svar koster ett.
// Lag uten liv blir spøkelser, og kan plage ett av de levende lagene på hvert spørsmål.
// Spørsmålene, svarene og klokka er som i vanlig quiz (spill.mjs). Her er bare det som er annerledes.
const EFFEKTER = ['taake', 'oppned', 'skjelv', 'mygg']; // se deltaker-moduser.css

export class SisteLag {
  form = 'overlev';

  constructor(spill, liv) {
    this.spill = spill;
    this.liv = liv;
    this.tapte = []; // lagene som mistet et liv på dette spørsmålet
    this.reddet = false; // alle ville røket ut samtidig, så ingen gjorde det
    this.spok = new Map(); // id til offeret -> { fra: id, effekt, start }
    for (const s of spill.spillere.values()) { s.liv = liv; s.ut = null; }
  }

  get levende() { return [...this.spill.spillere.values()].filter((s) => s.liv > 0); }
  get ferdig() { return this.levende.length < 2 || this.spill.nr >= this.spill.ko.length; }

  // Tida til å svare blir kortere for hvert femte spørsmål.
  get svarMs() {
    return this.spill.regler.svarMs * Math.max(0.4, 1 - 0.2 * Math.floor((this.spill.nr - 1) / 5));
  }

  // De som kommer for sent, får like mange liv som det laget som ligger dårligst an.
  nyttLag(s) {
    s.liv = Math.min(this.liv, ...this.levende.map((x) => x.liv));
    s.ut = null;
  }

  // Flest liv først, så de som holdt ut lengst, og til slutt poengene.
  sammenlign(a, b) {
    return b.liv - a.liv || (b.ut ?? Infinity) - (a.ut ?? Infinity) || b.poeng - a.poeng || 0;
  }

  nyttSporsmal() { this.spok.clear(); this.tapte = []; this.reddet = false; }
  aapnet() { for (const x of this.spok.values()) x.start = Date.now(); }

  etterFasit(svar) {
    const bom = this.levende.filter((s) => !svar.get(s.id)?.riktig);
    this.reddet = bom.length > 0 && bom.length === this.levende.length && bom.every((s) => s.liv === 1);
    this.tapte = this.reddet ? [] : bom;
    for (const s of this.tapte) this.settLiv(s, s.liv - 1);
  }

  settLiv(s, liv) {
    s.liv = Math.min(9, Math.max(0, liv));
    s.ut = s.liv ? null : s.ut ?? this.spill.nr;
  }

  // Gamemaster kan gi og ta liv.
  juster(nr, endring) {
    const s = [...this.spill.spillere.values()].find((x) => x.nr === nr);
    if (!s || ![1, -1].includes(endring) || this.spill.fase === 'slutt') return;
    this.settLiv(s, s.liv + endring);
    this.spill.sjekkAlleHarSvart();
    this.spill.meld();
  }

  // Hvert spøkelse får plage ett lag per spørsmål, og hvert lag plages av høyst ett.
  plag(id, nr) {
    const { spill } = this;
    const s = spill.spillere.get(id);
    const offer = this.levende.find((x) => x.nr === nr);
    if (!s || s.liv > 0 || !['les', 'svar'].includes(spill.fase)) return false;
    if ([...this.spok.values()].some((x) => x.fra === id)) return false;
    if (!offer) throw new Error('{Det laget|Den spilleren} kan ikke plages.');
    if (this.spok.has(offer.id)) throw new Error('Noen er der allerede. Velg {et annet lag|en annen}.');
    if (spill.naa.svar.has(offer.id)) throw new Error('{Det laget|Den spilleren} har alt svart. Velg {et annet lag|en annen}.');
    this.spok.set(offer.id, { fra: id, effekt: EFFEKTER[Math.floor(Math.random() * EFFEKTER.length)], start: Date.now() });
    spill.meld();
    return true;
  }

  visning(ut, id) {
    const { spill } = this;
    const navn = (pid) => spill.spillere.get(pid)?.navn;
    ut.modus = {
      form: this.form,
      liv: this.liv,
      igjen: this.levende.length,
      ferdig: this.ferdig,
      reddet: this.reddet,
      tapte: spill.fase === 'fasit' ? this.tapte.filter((s) => spill.spillere.has(s.id)).map((s) => ({ nr: s.nr, navn: s.navn, liv: s.liv })) : [],
      spok: [...this.spok].filter(([paa, x]) => navn(paa) && navn(x.fra)).map(([paa, x]) => ({ fra: navn(x.fra), paa: navn(paa), paaNr: spill.spillere.get(paa).nr })),
    };
    if (!ut.meg) return;
    const plaget = this.spok.get(id);
    const igjenMs = plaget && spill.regler.spokMs - (spill.fase === 'svar' ? Date.now() - plaget.start : 0);
    if (igjenMs > 0 && navn(plaget.fra)) ut.meg.spok = { effekt: plaget.effekt, fra: navn(plaget.fra), igjenMs };
    ut.meg.harPlaget = [...this.spok].filter(([, x]) => x.fra === id).map(([paa]) => navn(paa))[0] ?? null;
  }
}
