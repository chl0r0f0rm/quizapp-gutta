// Tegn og gjett: ett lag tegner på mobilen, og strekene vises med en gang på TV-en. De andre gjetter.
// Tegningen sendes i biter i egne meldinger («strek»), ikke sammen med resten av tilstanden.
import { Modus } from './modus.mjs';
import { TEGNEORD } from './tegneord.mjs';
import { vurderGjett } from './tekst.mjs';
import { verdi } from '../public/poengregel.js';
import { TEMAER } from '../public/temaer.js';
import { ANTALL_FARGER, ANTALL_TYKKELSER } from '../public/lerret.js';

const TEGNER_FAAR = 50; // for hvert lag som gjetter riktig
const TEGNER_MAKS = 200;
const MAKS_TALL = 40000; // to for hvert punkt i tegningen
const MAKS_GJETT = 40;
const PAUSE = 300; // ms mellom hvert gjett fra samme lag

export class Tegn extends Modus {
  // omganger: så mange ganger hvert lag får tegne.
  constructor(spill, omganger) {
    super(spill, 'tegn');
    this.turer = Array.from({ length: omganger }, () => spill.stokk(this.lag).map((s) => s.id)).flat();
    this.nyRunde();
  }

  get antall() { return this.spill.nr + this.igjen.length; }
  get igjen() { return this.turer.filter((id) => this.spill.spillere.has(id)); }

  // Er laget frakoblet, går turen til det neste. Er ingen andre på, får det tegne likevel.
  // forst er laget som skal tegne når runden spilles på nytt.
  nyRunde(forst) {
    const { spill } = this;
    this.turer = this.igjen;
    const bilde = spill.taBilde({ turer: [...this.turer] });
    const i = this.turer.includes(forst) ? this.turer.indexOf(forst) : Math.max(0, this.turer.findIndex((id) => spill.paa(spill.spillere.get(id))));
    [this.tegner] = this.turer.splice(i, 1);
    bilde.form.tegner = this.tegner;
    bilde.tekst = `${this.kort(this.tegner).navn} tegner`;
    spill.nr++;
    this.ord = null;
    this.forslag = this.trekkOrd();
    this.strek = []; // { f, t, p: [x, y, x, y, …] }
    this.tall = 0;
    this.gjett = []; // { id, tekst, dom, ms }
    this.riktige = new Map(); // id -> { ms, poeng }
    this.poeng.clear();
    spill.gaaTil('ord', spill.regler.ordMs, () => this.velgOrd(this.tegner, 0));
  }

  // Samme lag tegner, med nye ord.
  paaNytt({ turer, tegner }) {
    this.turer = turer;
    if (this.igjen.length) this.nyRunde(tegner);
    else this.spill.tilTavle('slutt'); // alle som skulle tegne, er kastet ut
  }

  trekkOrd() {
    const { brukt, temaId } = this.spill;
    const sesong = TEGNEORD[TEMAER[temaId].sesong ?? 'jul'] ?? TEGNEORD.middels;
    return ['lett', 'middels', 'vanskelig'].map((n, i) => {
      const alle = i === 1 && Math.random() < 0.6 ? sesong : TEGNEORD[n];
      const nye = alle.filter((o) => !brukt.has(`tegn:${o}`));
      const ord = this.spill.stokk(nye.length ? nye : alle)[0];
      return ord;
    });
  }

  velgOrd(id, i) {
    if (this.spill.fase !== 'ord' || id !== this.tegner || !this.forslag[i]) return false;
    this.ord = this.forslag[i];
    this.spill.brukt.add(`tegn:${this.ord}`);
    this.aapnet = Date.now();
    this.spill.gaaTil('tegn', this.spill.regler.tegnMs, () => this.avslor());
    this.spill.meld();
    return true;
  }

  // Bitene kommer i rekkefølge fra tegneren. Det som ikke stemmer, avvises i sin helhet.
  // ops: ['ny', farge, tykkelse, x, y, …], ['mer', x, y, …], ['angre'] eller ['tom']
  tegnStrek(id, nr, ops) {
    if (this.spill.fase !== 'tegn' || id !== this.tegner || nr !== this.spill.nr) return false;
    if (!Array.isArray(ops) || !ops.length || ops.length > 60) return false;
    const punkter = (p) => p.length % 2 === 0 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000);
    const lovlig = (o) => {
      if (!Array.isArray(o)) return false;
      if (o[0] === 'ny') return Number.isInteger(o[1]) && o[1] >= 0 && o[1] < ANTALL_FARGER && Number.isInteger(o[2]) && o[2] >= 0 && o[2] < ANTALL_TYKKELSER && o.length > 4 && punkter(o.slice(3));
      if (o[0] === 'mer') return o.length > 2 && punkter(o.slice(1));
      return (o[0] === 'angre' || o[0] === 'tom') && o.length === 1;
    };
    if (!ops.every(lovlig)) return false;
    if (this.tall + ops.reduce((n, o) => n + o.length, 0) > MAKS_TALL) throw new Error('Arket er fullt. Trykk «Tøm» for å begynne på nytt.');
    for (const o of ops) {
      if (o[0] === 'ny') this.strek.push({ f: o[1], t: o[2], p: o.slice(3) });
      else if (o[0] === 'mer') this.strek.at(-1)?.p.push(...o.slice(1));
      else if (o[0] === 'angre') this.strek.pop();
      else this.strek = [];
    }
    this.tall = this.strek.reduce((n, s) => n + s.p.length, 0);
    this.spill.vedStrek?.({ nr: this.spill.runde, ops });
    return true;
  }

  // Hele tegningen, til skjermer som kobler seg til midt i.
  tegningFor(id) {
    if (!['tegn', 'fasit'].includes(this.spill.fase) || (id && id !== this.tegner)) return null;
    return { nr: this.spill.runde, alt: this.strek };
  }

  // Svaret går bare til laget selv, så mobilen kan si «nesten» uten at de andre hører det.
  gjettOrd(id, nr, tekst) {
    const { spill } = this;
    const s = spill.spillere.get(id);
    if (!s || spill.fase !== 'tegn' || nr !== spill.nr || id === this.tegner || this.riktige.has(id)) return { dom: null };
    tekst = spill.rens(tekst, MAKS_GJETT);
    const ms = Date.now();
    if (!tekst || ms - (s.sisteGjett ?? 0) < PAUSE) return { dom: null };
    s.sisteGjett = ms;
    const dom = vurderGjett(tekst, this.ord);
    this.gjett.push({ nr: this.gjett.length, id, tekst, dom });
    if (dom === 'riktig') this.riktig(id);
    spill.meld();
    return { dom };
  }

  // Gamemaster kan godta et gjett som er godt nok.
  godkjenn(nr) {
    const g = this.gjett[nr];
    if (this.spill.fase !== 'tegn' || !g || !this.spill.spillere.has(g.id) || this.riktige.has(g.id)) return;
    g.dom = 'riktig';
    this.riktig(g.id);
    this.spill.meld();
  }

  riktig(id) {
    this.riktige.set(id, { poeng: verdi({ maks: this.spill.regler.maks, minst: this.spill.regler.minst, fullMs: this.spill.regler.tegnMs }, Date.now() - this.aapnet) });
    this.sjekk();
  }

  levert(id) { return this.spill.fase === 'tegn' && this.riktige.has(id); }
  sjekk() { if (this.spill.fase === 'tegn' && this.alleHarLevert((s) => s.id !== this.tegner)) this.avslor(); }

  skynd(fase) {
    if (fase === 'ord') this.velgOrd(this.tegner, 0);
    else this.avslor();
  }

  avslor() {
    const rader = new Map([...this.riktige].map(([id, x]) => [id, { poeng: x.poeng, svar: this.ord, riktig: true }]));
    for (const s of this.lag) {
      const siste = this.gjett.filter((g) => g.id === s.id).at(-1);
      if (!rader.has(s.id) && siste) rader.set(s.id, { poeng: 0, svar: siste.tekst, riktig: false });
    }
    if (this.spill.spillere.has(this.tegner)) rader.set(this.tegner, { poeng: Math.min(TEGNER_MAKS, this.riktige.size * TEGNER_FAAR), svar: `Tegnet «${this.ord}»`, riktig: this.riktige.size > 0 });
    this.delUt(rader);
  }

  fjernet(id) {
    this.riktige.delete(id);
    if (id !== this.tegner || !['ord', 'tegn'].includes(this.spill.fase)) return;
    if (this.spill.fase === 'tegn') this.avslor();
    else if (this.igjen.length) { this.spill.nr--; this.spill.bilder.pop(); this.nyRunde(); } else this.spill.tilTavle('slutt');
  }

  visning(ut, id, gm) {
    const { fase } = this.spill;
    const m = ut.modus = { form: this.form };
    if (fase === 'slutt') return;
    const tegner = id === this.tegner;
    m.tegner = this.kort(this.tegner);
    m.antallRiktige = this.riktige.size;
    m.riktige = this.korte(this.riktige.keys()).map((x) => x.nr);
    if (fase === 'ord' && (gm || tegner)) m.forslag = this.forslag;
    if (fase === 'fasit' || (fase === 'tegn' && (gm || tegner))) m.ord = this.ord;
    // De nære gjettene vises ikke for de andre, for da er det bare å rette skrivefeilen.
    if (fase !== 'ord') {
      m.gjett = this.gjett.filter((g) => this.spill.spillere.has(g.id)).slice(-30).map((g) => ({
        ...this.kort(g.id), lag: this.kort(g.id).nr, nr: g.nr, dom: g.dom, ...((gm || fase === 'fasit' || tegner || g.dom === 'feil' || g.id === id) && { tekst: g.tekst }),
      }));
      if (id) m.gjett = m.gjett.filter((g) => tegner || g.nr === this.gjett.filter((x) => x.id === id).at(-1)?.nr);
    }
    if (ut.meg) Object.assign(ut.meg, { tegner, riktig: this.riktige.has(id) });
  }
}
