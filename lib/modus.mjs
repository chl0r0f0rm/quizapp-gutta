// Felles for spillformene som ikke er en vanlig quiz: Bløffen, Hvem i rommet og Tegn og gjett.
// Spillet selv (klokka, lagene og poengene) ligger i spill.mjs. Hver form bestemmer egne faser,
// hva som er levert, og hva skjermene får se i «modus».
export class Modus {
  constructor(spill, form) {
    this.spill = spill;
    this.form = form;
    this.poeng = new Map(); // id -> poengene laget fikk i denne runden
  }

  get lag() { return [...this.spill.spillere.values()]; }
  get ferdig() { return this.spill.nr >= this.antall; }

  kort(id) {
    const s = this.spill.spillere.get(id);
    return s ? { nr: s.nr, navn: s.navn, figur: s.figur } : null;
  }

  korte(ider) { return [...ider].map((id) => this.kort(id)).filter(Boolean); }

  // Har alle tilkoblede lag som skal levere, gjort det, venter vi ikke på klokka.
  alleHarLevert(trenger = () => true) {
    const aktive = this.lag.filter((s) => this.spill.paa(s) && trenger(s));
    return aktive.length > 0 && aktive.every((s) => this.levert(s.id));
  }

  // rader: id -> { poeng, svar, riktig }. Alle lag får en linje i loggen til gamemaster.
  delUt(rader) {
    this.poeng.clear();
    for (const s of this.lag) {
      const r = rader.get(s.id) ?? { poeng: 0, svar: '', riktig: false };
      this.poeng.set(s.id, r.poeng);
      s.poeng += r.poeng;
      s.historikk.push({ nr: this.spill.nr, jeopardy: true, valg: null, sek: 0, ...r });
    }
    this.spill.gaaTil('fasit');
  }

  videre() {
    const { fase } = this.spill;
    if (fase === 'slutt') this.spill.nullstill();
    else if (fase !== 'fasit') this.skynd(fase);
    else if (this.ferdig) this.spill.tilTavle('slutt');
    else this.nyRunde();
  }

  // Det gamemaster får til når noe trenger et dytt. Hver form sier hva som skjer.
  skynd() {}
  sjekk() {}
  fjernet() {}
  svar() { return false; }
  levert() { return false; }
}
