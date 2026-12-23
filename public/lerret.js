// Tegningen i Tegn og gjett. Brukes av mobilen som tegner, og av TV-en og gamemaster som ser på.
// Alle mål går fra 0 til 1000, så tegningen er lik på alle skjermer.
export const FARGER = ['#111111', '#e2001a', '#1565c0', '#2e9e1f', '#ffc800', '#7a4a22', '#ff7ab8', '#ffffff'];
export const FARGENAVN = ['Svart', 'Rød', 'Blå', 'Grønn', 'Gul', 'Brun', 'Rosa', 'Viskelær'];
export const TYKKELSER = [8, 20, 48];
export const ANTALL_FARGER = FARGER.length;
export const ANTALL_TYKKELSER = TYKKELSER.length;

export class Lerret {
  constructor() {
    this.strek = []; // { f, t, p: [x, y, x, y, …] }
    this.nr = null; // runden tegningen hører til
    this.el = null;
  }

  // Lerretet kan bli laget på nytt når skjermen tegnes, så det festes hver gang.
  fest(el) {
    if (el === this.el && el?.width === this.storrelse()) return;
    this.el = el;
    if (el) this.tegnAlt();
  }

  storrelse() {
    return Math.max(200, Math.min(1400, Math.round((this.el?.clientWidth || 700) * Math.min(2, devicePixelRatio))));
  }

  tom(nr) {
    this.nr = nr;
    this.strek = [];
    this.tegnAlt();
  }

  // Fra serveren: enten hele tegningen (alt) eller de siste bitene (ops).
  motta({ nr, alt, ops }) {
    if (alt) { this.nr = nr; this.strek = alt; return this.tegnAlt(); }
    if (nr !== this.nr) this.tom(nr);
    this.utfor(ops);
  }

  utfor(ops) {
    for (const o of ops) {
      if (o[0] === 'ny') { this.strek.push({ f: o[1], t: o[2], p: o.slice(3) }); this.tegnStrek(this.strek.at(-1), 0); }
      else if (o[0] === 'mer') {
        const s = this.strek.at(-1);
        if (!s) continue;
        const fra = s.p.length - 2;
        s.p.push(...o.slice(1));
        this.tegnStrek(s, fra);
      } else { if (o[0] === 'angre') this.strek.pop(); else this.strek = []; this.tegnAlt(); }
    }
  }

  tegnAlt() {
    if (!this.el) return;
    this.el.width = this.el.height = this.storrelse();
    for (const s of this.strek) this.tegnStrek(s, 0);
  }

  // fra: plassen til første punkt som skal med. Ett punkt alene blir en prikk.
  tegnStrek({ f, t, p }, fra) {
    const c = this.el?.getContext('2d');
    if (!c) return;
    const m = this.el.width / 1000;
    c.strokeStyle = FARGER[f];
    c.lineWidth = TYKKELSER[t] * m;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(p[fra] * m, p[fra + 1] * m);
    for (let i = fra + 2; i < p.length; i += 2) c.lineTo(p[i] * m, p[i + 1] * m);
    if (p.length === fra + 2) c.lineTo(p[fra] * m, p[fra + 1] * m + 0.01);
    c.stroke();
  }
}
