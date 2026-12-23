// Hvem i rommet? Alle stemmer på laget påstanden passer best på. De som stemmer som flertallet, får poeng.
// Legg gjerne til flere påstander. De bør være morsomme for den som vinner dem også.
import { Modus } from './modus.mjs';

const POENG = 100;

export const PASTANDER = [
  'Hvem ville overlevd kortest på en øde øy?',
  'Hvem har flest uåpnede e-poster?',
  'Hvem ville sovnet først på en rakettoppskytning?',
  'Hvem kommer til å snakke høyest på nattbussen?',
  'Hvem ville glemt passet hjemme på vei til flyplassen?',
  'Hvem har den rareste matpakka?',
  'Hvem ville grått først av en hundefilm?',
  'Hvem setter opp juletreet i oktober?',
  'Hvem ville blitt lurt av en nigeriansk prins?',
  'Hvem har den lengste handlelista og kommer hjem med chips?',
  'Hvem ville tapt armbryting mot en tiåring?',
  'Hvem ler høyest av sine egne vitser?',
  'Hvem ville trykket på den røde knappen det står «ikke trykk» på?',
  'Hvem ville vunnet en konkurranse i å gjøre ingenting?',
  'Hvem har flest halvtomme shampoflasker i dusjen?',
  'Hvem ville gått seg vill på IKEA?',
  'Hvem kommer alltid ti minutter for sent og sier «trafikk»?',
  'Hvem ville danset på bordet uten en dråpe innabords?',
  'Hvem ville klart seg best i et zombieangrep?',
  'Hvem ville holdt lengst tale i sitt eget bryllup?',
  'Hvem har flest skruer til overs etter å ha skrudd sammen en hylle?',
  'Hvem ville tatt med hårføner på telttur?',
  'Hvem ville kranglet med GPS-en?',
  'Hvem har googlet seg selv i dag?',
  'Hvem ville blitt statsminister ved en feil?',
  'Hvem ville spist den siste biten uten å spørre?',
  'Hvem ville skrevet en sint anmeldelse av en benk?',
  'Hvem ville adoptert en måke?',
  'Hvem har den dårligste sangstemmen og den største selvtilliten?',
  'Hvem ville bestilt pizza midt i en middag?',
  'Hvem ville ringt kundeservice bare for å prate?',
  'Hvem ville vunnet «Mesternes mester» på ren flaks?',
  'Hvem ville startet en podkast om seg selv?',
  'Hvem ville overlevd lengst uten mobil?',
  'Hvem ville kjøpt en båt etter to øl?',
  'Hvem kan alle replikkene i en film ingen andre har sett?',
  'Hvem ville klappet når flyet lander?',
  'Hvem ville tatt på seg genseren feil vei og beholdt den slik?',
  'Hvem har flest nettleserfaner åpne akkurat nå?',
  'Hvem ville laget lutefisk frivillig en tirsdag?',
  'Hvem ville blitt venn med en innbruddstyv?',
  'Hvem ville hatt best hår i en orkan?',
  'Hvem ville løpt fra regninga ved et uhell?',
  'Hvem har den tristeste potteplanta?',
  'Hvem ville gitt bort en gave de fikk i fjor?',
  'Hvem ville lest bruksanvisningen først når noe tok fyr?',
  'Hvem ville utfordret kongen i Mario Kart?',
  'Hvem ville trengt lengst tid på å velge is?',
  'Hvem ville kommet i avisa for noe pinlig?',
  'Hvem ville fått eget reality-program?',
  'Hvem ville vært den strengeste læreren?',
  'Hvem har sagt «bare fem minutter til» flest ganger?',
  'Hvem ville pakket kofferten kvarteret før avreise?',
  'Hvem ville gjemt godteri for sin egen familie?',
  'Hvem ville tapt mot en gås?',
  'Hvem ville skrytt mest av en femteplass?',
  'Hvem ville meldt seg på maraton uten å ha trent?',
  'Hvem ville glemt sin egen bursdag?',
  'Hvem snakker mest i søvne?',
  'Hvem ville prøvd å klappe en elg?',
  'Hvem ville blitt den verste nissen?',
  'Hvem ville hatt med eget krydder på restaurant?',
  'Hvem ville låst seg ute i bare undertøyet?',
  'Hvem ville vært først ut av gjemmestedet i gjemsel?',
  'Hvem ville laget en gruppechat for alt?',
  'Hvem har den eldste mobilen og er stolt av det?',
  'Hvem ville brukt en time på å slippe unna ti minutter arbeid?',
  'Hvem ville sunget i dusjen så naboene klaget?',
  'Hvem ville blitt best som spion?',
  'Hvem ville røpet hemmeligheten først?',
  'Hvem ville spist noe fra gulvet etter fem sekunder?',
  'Hvem ville spist noe fra gulvet etter fem minutter?',
  'Hvem ville funnet opp en ubrukelig dings og blitt rik?',
  'Hvem ville hatt det ryddigste verktøyskapet?',
  'Hvem ville startet matkrig?',
  'Hvem ville juksa i Monopol?',
  'Hvem ville tatt selfie med en fartsboks?',
  'Hvem ville tatt på seg sokker i sandaler med stolthet?',
  'Hvem ville klart å gå på en glassdør to ganger?',
  'Hvem ville vært morsomst å sitte fast i heisen med?',
  'Hvem ville vært verst å sitte fast i heisen med?',
  'Hvem ville du ringt hvis bilen sto midt på fjellet?',
  'Hvem kommer til å vinne denne quizen?',
];

export class Hvem extends Modus {
  constructor(spill, runder) {
    super(spill, 'hvem');
    const nye = spill.stokk(PASTANDER.filter((p) => !spill.brukt.has(p)));
    this.ko = [...nye, ...spill.stokk(PASTANDER.filter((p) => spill.brukt.has(p)))].slice(0, runder);
    this.antall = this.ko.length;
    this.nyRunde();
  }

  nyRunde() {
    const { spill } = this;
    const bilde = spill.taBilde();
    this.pastand = bilde.tekst = this.ko[spill.nr++];
    spill.brukt.add(this.pastand);
    spill.vist.add(this.pastand);
    this.stemmer = new Map(); // id -> id til laget det ble stemt på
    this.poeng.clear();
    spill.gaaTil('stem', spill.regler.stemMs, () => this.avslor());
  }

  // Påstandene lagene har sett, byttes ut med nye.
  paaNytt() {
    const { spill } = this;
    const nye = spill.stokk(PASTANDER).filter((p) => !spill.vist.has(p) && !this.ko.includes(p)).sort((a, b) => spill.brukt.has(a) - spill.brukt.has(b));
    this.ko = this.ko.map((p, i) => (i >= spill.nr && spill.vist.has(p) ? nye.shift() ?? p : p));
    this.nyRunde();
  }

  levert(id) { return this.spill.fase === 'stem' && this.stemmer.has(id); }

  // valg er nummeret til laget. Man kan godt stemme på seg selv.
  svar(id, valg) {
    const paa = this.lag.find((s) => s.nr === valg);
    if (this.spill.fase !== 'stem' || !this.spill.spillere.has(id) || !paa || this.stemmer.has(id)) return false;
    this.stemmer.set(id, paa.id);
    this.sjekk();
    this.spill.meld();
    return true;
  }

  sjekk() { if (this.spill.fase === 'stem' && this.alleHarLevert()) this.avslor(); }
  skynd() { this.avslor(); }

  // Det må minst to stemmer til for å være et flertall. Står det likt på toppen, teller alle på topp.
  avslor() {
    const antall = new Map();
    for (const paa of this.stemmer.values()) antall.set(paa, (antall.get(paa) ?? 0) + 1);
    const mest = Math.max(0, ...antall.values());
    this.topp = mest < 2 ? [] : [...antall].filter(([, n]) => n === mest).map(([id]) => id);
    this.delUt(new Map([...this.stemmer].map(([id, paa]) => {
      const med = this.topp.includes(paa);
      return [id, { poeng: med ? POENG : 0, svar: this.spill.spillere.get(paa)?.navn ?? '', riktig: med }];
    })));
  }

  fjernet(id) {
    this.stemmer.delete(id);
    for (const [fra, paa] of this.stemmer) if (paa === id) this.stemmer.delete(fra); // de får stemme på nytt
    if (this.topp) this.topp = this.topp.filter((x) => x !== id);
  }

  visning(ut, id, gm) {
    const { fase } = this.spill;
    const m = ut.modus = { form: this.form };
    if (fase === 'slutt') return;
    m.tekst = this.pastand;
    m.antallLevert = this.stemmer.size;
    if (gm) m.levert = Object.fromEntries([...this.stemmer].map(([fra, paa]) => [this.kort(fra)?.nr, this.kort(paa)?.navn]));
    if (fase === 'fasit') {
      m.resultat = this.lag
        .map((s) => ({ ...this.kort(s.id), stemmer: this.korte([...this.stemmer].filter(([, paa]) => paa === s.id).map(([fra]) => fra)), topp: this.topp.includes(s.id) }))
        .sort((a, b) => b.stemmer.length - a.stemmer.length || a.nr - b.nr);
    }
    if (ut.meg) m.valgt = this.kort(this.stemmer.get(id));
  }
}
