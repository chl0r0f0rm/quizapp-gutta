// Spillereglene for hver spillform, med små tegninger i samme strek som resten av quizen.
// Siden viser ingen fasit og hører ikke til noe rom.
import { FIGUR, FLAMME } from '/figurer.js';
import { SPOK, hjerter } from '/moduser.js';
import { brukOrd } from '/ord.js';
import { lagfarge, sett } from '/strom.js';
import { holdPlass } from '/tema.js';
import { TEMAER } from '/temaer.js';
import { valgtTema } from '/valgttema.js';

const $ = (id) => document.getElementById(id);

// Gamemaster sender med temaet og ordvalget, så siden er som resten av kvelden.
const onsker = new URLSearchParams(location.search);
brukOrd(onsker.get('ord'));
document.documentElement.dataset.tema = valgtTema;
const FIG = TEMAER[valgtTema].figurer;
const figur = (i) => FIGUR[FIG[i % FIG.length]];

// ---------- tegningene ----------
const ALTERNATIVER = ['Sydney', 'Canberra', 'Melbourne', 'Perth'];
const ball = (i) => `<i class="ball" style="background:var(--f${i})">${'ABCD'[i]}</i>`;
const mobil = (innhold, topp = '') => `<div class="mobil">${topp ? `<p class="topp">${topp}</p>` : ''}${innhold}</div>`;
const buzz = (liten = false) => `<span class="buzz${liten ? ' liten' : ''}">Buzz!</span>`;

const KATEGORIER = ['Sport', 'Film', 'Mat', 'Musikk', 'Natur', 'Historie', 'Geografi', 'Spill', 'Kunst'];
// ruter: lagnummer (0, 1, 2) eller null. linje: rutene som lyser. valgt: ruta som blir valgt.
const sjakk = ({ ruter = [], linje = [], valgt = -1, kategorier = true, side = 3 } = {}) => `<div class="sjakkbilde" style="--side:${side}">${Array.from({ length: side * side }, (_, i) => {
  const lag = ruter[i];
  if (lag != null) return `<span class="eid${linje.includes(i) ? ' vinn' : ''}" style="--lag:${lagfarge(lag + 1)}">${figur(lag)}</span>`;
  return `<span class="${i === valgt ? 'valgt' : ''}">${kategorier ? KATEGORIER[i] : ''}</span>`;
}).join('')}</div>`;

const JKAT = ['Sport', 'Film', 'Mat', 'Natur'];
const JTATT = new Set(['01', '13', '22', '24', '30', '31']); // «kolonne rad» som er spilt
const jbrett = (valgt = '') => `<div class="jbrett">${JKAT.map((k) => `<b>${k}</b>`).join('')}${[0, 1, 2, 3, 4].flatMap((r) => JKAT.map((_, k) => {
  const id = `${k}${r}`;
  return JTATT.has(id) ? '<span class="tom"></span>' : `<span class="${id === valgt ? 'valgt' : ''}">${(r + 1) * 100}</span>`;
})).join('')}</div>`;

const pall = () => `<div class="pall">${[[1, 62], [0, 100], [2, 40]].map(([i, h]) => `<div style="--h:${h}">${figur(i)}<b>${i + 1}</b></div>`).join('')}</div>`;

// Ser ut som en QR-kode, men går ingen steder.
const QR = ['###.#.###', '#.#..##.#', '###.#.###', '...##.#..', '#.##..##.', '.#..##.#.', '###.#..##', '#.#.##.#.', '###..##.#'];

const BILDE = {
  koden: () => mobil(`<div class="qr">${QR.map((r) => [...r].map((c) => `<i class="${c === '#' ? 'sort' : ''}"></i>`).join('')).join('')}</div>`, 'Skann koden'),
  tv: () => `<div class="tv"><div class="skjerm"><span class="lapp">Spørsmål 3 av 20</span><b>Hva er hovedstaden i Australia?</b><span class="klokke">3</span></div><div class="fot"></div></div>`,
  gm: () => `<div class="gmbilde"><span class="knapp liten">Neste spørsmål</span><span class="tast">Mellomrom</span><span class="pm"><i>−50</i><i>+50</i></span></div>`,
  svar: () => mobil(`<div class="valgene">${ALTERNATIVER.map((a, i) => `<span class="${i === 1 ? 'trykt' : ''}">${ball(i)}${a}</span>`).join('')}</div>`),
  fart: () => `<div class="fart"><svg viewBox="0 0 200 100" preserveAspectRatio="none"><defs><linearGradient id="fartfarge"><stop offset="0" style="stop-color:var(--gull)"/><stop offset="1" style="stop-color:var(--rod)"/></linearGradient></defs><path d="M4 4C22 50 70 64 196 66V96H4Z" fill="url(#fartfarge)" stroke="#111" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><b class="hoy">150</b><b class="lav">50</b><span class="akse"><span>Med en gang</span><span>Tida ute</span></span></div>`,
  slider: () => `<div class="sliderbilde"><p>Hvor høyt er Eiffeltårnet?</p><div class="bane"><i class="sone"></i><i class="fasit"></i><b class="knott"></b></div><div class="ender"><span>100 m</span><span>500 m</span></div></div>`,
  flamme: () => `<div class="flammebilde"><span class="flamme">${FLAMME}<b>4</b></span><span class="bonus">+20</span></div>`,
  pall,
  jbrett: () => jbrett(),
  velg: () => mobil(jbrett('20'), '{Deres|Din} tur!'),
  buzzer: () => `<div class="buzzbilde">${buzz()}</div>`,
  pluss: () => `<div class="dombilde"><span class="riktig">${figur(0)}<b>+300</b></span><span class="feil">${figur(1)}<b>−300</b></span></div>`,
  skriv: () => `<div class="skrivbilde">${mobil('<span class="felt">kanbera</span><span class="send">Send</span>', 'Skriv svaret')}<div class="gmdom"><span class="ja">✓ Godkjenn</span><span class="nei">✗ Feil</span></div></div>`,
  sjakk: () => sjakk(),
  tur: () => `<div class="turbilde"><span class="merke" style="--lag:${lagfarge(1)}">${figur(0)}</span>${sjakk({ valgt: 4 })}</div>`,
  ta: () => sjakk({ ruter: [null, null, null, null, 0, null, null, 1, null] }),
  stjel: () => `<div class="stjelbilde">${buzz(true)}${sjakk({ ruter: [null, 1, null, null, 0, null, null, 1, null], linje: [1] })}</div>`,
  rad: () => sjakk({ ruter: [0, 1, null, 2, 0, 1, null, 2, 0], linje: [0, 4, 8] }),
  stort: () => sjakk({ side: 5, kategorier: false, ruter: Object.assign(Array(25).fill(null), { 1: 1, 6: 0, 8: 2, 12: 0, 13: 1, 16: 3, 18: 0, 21: 2 }), linje: [6, 12, 18] }),
  fullt: () => `<div class="fulltbilde">${sjakk({ ruter: [0, 1, 0, 0, 1, 1, 1, 0, 0] })}<p><span style="--lag:${lagfarge(1)}">5</span> mot <span style="--lag:${lagfarge(2)}">4</span></p></div>`,
  liv: () => `<div class="livbilde">${[3, 2, 1].map((n, i) => `<span>${figur(i)}${hjerter(n, 3)}</span>`).join('')}</div>`,
  mist: () => `<div class="livbilde mist"><span>${figur(1)}${hjerter(1, 3)}</span><b>−1</b></div>`,
  klokker: () => `<div class="klokkebilde">${[20, 16, 12, 8].map((n, i) => `<i style="--s:${1 - i * 0.15}">${n}</i>`).join('')}</div>`,
  spok: () => `<div class="spokbilde">${SPOK}${mobil(`<div class="valgene taake">${ALTERNATIVER.map((a, i) => `<span>${ball(i)}${a}</span>`).join('')}</div>`)}</div>`,
  logn: () => mobil('<span class="felt">Kengurustad</span><span class="send">Lever</span>', 'Skriv en løgn'),
  bland: () => `<div class="blandebilde">${['Sydney', 'Kengurustad', 'Canberra', 'Ny-Moss'].map((x) => `<span>${x}</span>`).join('')}</div>`,
  avslor: () => '<div class="blandebilde to"><span class="sant">Canberra<b>Sant! +100</b></span><span class="logn">Kengurustad<b>Lurte to: +100</b></span></div>',
  pastand: () => '<div class="tv"><div class="skjerm"><span class="lapp">Runde 1 av 10</span><b>Hvem ville adoptert en måke?</b></div><div class="fot"></div></div>',
  stem: () => mobil(`<div class="valgene">${[0, 1, 2].map((i) => `<span class="${i === 1 ? 'trykt' : ''}">${figur(i)}</span>`).join('')}</div>`, 'Stem'),
  flertall: () => `<div class="stemmebilde">${[[1, 100, 4], [0, 50, 2], [2, 25, 1]].map(([i, w, n]) => `<div>${figur(i)}<i style="--w:${w}%">${n}</i></div>`).join('')}</div>`,
  ord: () => mobil('<div class="valgene"><span>Hatt</span><span class="trykt">Snømann</span><span>Nattbuss</span></div>', 'Velg ord'),
  tegning: () => `<div class="tegnebilde"><svg viewBox="0 0 100 100"><g fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M50 52c-20-2-27 14-22 27 6 13 38 14 45 0 5-14-4-28-23-27zM50 51c-13 0-16-11-13-18 4-9 23-10 27 0 3 8-2 18-14 18zM34 22l31-3M40 20l-1-13 20-1 1 13M29 63L10 50M73 63l18-14"/><path d="M46 36h.1M56 35h.1" stroke-width="5"/><path d="M50 40l15 4-15 1" stroke="#ff8a00"/></g></svg></div>`,
  gjett: () => mobil('<span class="felt">potet</span><span class="send">Gjett</span>', 'Hva tegnes?'),
};

// ---------- reglene ----------
const FORMER = [
  {
    id: 'felles', navn: 'Før dere starter',
    inn: 'Gjelder alle spillformene. Klassisk quiz og Siste {lag|spiller} står tar opptil 60 {lag|spillere}, de andre opptil 30.',
    steg: [
      ['koden', '{Ett lag|Én spiller} per mobil', 'Skann koden på TV-en. Skriv {lagnavn|navnet ditt}, velg figur og {laglyd|lyd}.'],
      ['tv', 'Følg med på TV-en', 'Spørsmålene, brettet og poengtavla står på storskjermen.'],
      ['gm', 'Gamemaster styrer', 'Gamemaster velger spillform, går videre og kan gi eller ta 50 poeng. Klassisk quiz kan også gå av seg selv.'],
    ],
  },
  {
    id: 'klassisk', navn: 'Klassisk quiz',
    inn: 'Alle svarer på hvert spørsmål samtidig. Raske svar gir mest.',
    steg: [
      ['tv', 'Les spørsmålet', 'Spørsmålet kommer på TV-en. Svarknappene åpner etter noen sekunder.'],
      ['svar', 'Svar på mobilen', 'Trykk på ett av de fire svarene. {Dere|Du} får ett forsøk, og det kan ikke angres.'],
      ['fart', 'Raskt er best', 'Riktig svar gir alltid 50 poeng, og opptil 100 til for fart. Fartspoengene faller mest de første sekundene. Feil svar gir 0.'],
      ['slider', 'Gjett tallet', 'Noen spørsmål har et tall som svar. Dra knappen dit {dere|du} tror, og finjuster med pluss og minus. Nærmest får mest, og mer enn en femdel av skalaen unna gir 0.'],
      ['flamme', 'Streak', 'Tre riktige på rad tenner flammen og gir 10 ekstra. Bonusen øker med 10 for hvert nye riktige svar, opp til 100, helt til {dere|du} bommer.'],
      ['pall', 'Vinneren', 'Poengene vises når fasiten kommer. Flest poeng etter siste spørsmål vinner.'],
    ],
  },
  {
    id: 'jeopardy', navn: 'Jeopardy',
    inn: 'Et brett med fem spørsmål i hver kategori, fra 100 til 500 poeng. Jo mer poeng, jo vanskeligere.',
    steg: [
      ['jbrett', 'Brettet', 'Kategoriene står øverst og poengene under. Spilte ruter blir tomme.'],
      ['velg', 'Velg rute', '{Laget|Spilleren} som har tur, velger kategori og poeng på mobilen. Hvem som begynner, trekkes.'],
      ['buzzer', 'Buzz!', 'Spørsmålet kommer ord for ord, og buzzeren er åpen hele tida. Buzzer noen, stopper det til {laget|spilleren} har svart.'],
      ['pluss', 'Pluss eller minus', 'Riktig svar gir poengene, og {dere|du} velger neste rute. Feil svar trekker like mye, og de andre kan buzze.'],
      ['skriv', 'Alternativer eller skrive selv', 'Gamemaster bestemmer før start. Skriver {lagene|spillerne} svaret, dømmer gamemaster.'],
      ['pall', 'Vinneren', 'Når brettet er tomt, vinner {laget|den} med flest poeng. Poengene kan gå under null.'],
    ],
  },
  {
    id: 'bondesjakk', navn: 'Bondesjakk',
    inn: 'Tre på rad, men hver rute er et spørsmål. Brettet har 9, 16 eller 25 ruter med hver sin kategori.',
    steg: [
      ['sjakk', 'Brettet', 'Hver rute er en kategori. Gamemaster velger 3 × 3, 4 × 4 eller 5 × 5.'],
      ['tur', '{Deres|Din} tur', 'Turen går på rundgang. {Laget|Spilleren} som har tur, velger rute og svarer først, uten buzzer.'],
      ['ta', 'Ta ruta', 'Riktig svar tar ruta. Den får {lagets|din} farge og figur.'],
      ['stjel', 'Stjel ruta', 'Feil svar åpner buzzeren for de andre, og riktig svar stjeler ruta. Tar ingen den, får den et nytt spørsmål neste gang.'],
      ['rad', 'Tre på rad', 'Vannrett, loddrett eller på skrå. Første {lag|spiller} med tre på rad vinner med en gang.'],
      ['stort', 'Store brett', 'Passer best når dere er flere enn to. Gamemaster kan også bestemme at det må være fire på rad.'],
      ['fullt', 'Fullt brett', 'Blir brettet fullt uten vinner, vinner {laget|den} med flest ruter.'],
    ],
    poeng: 'Hver rute gir 100 poeng, og den som vinner, får så mye ekstra at ingen kan gå forbi. Det er ingen minuspoeng.',
  },
  {
    id: 'overlev', navn: 'Siste {lag|spiller} står',
    inn: 'Vanlige spørsmål, men feil svar koster et liv. {Det siste laget|Den siste spilleren} med liv vinner. Dere må være minst to {lag|spillere}.',
    steg: [
      ['liv', 'Tre liv', 'Alle starter med like mange liv. Gamemaster kan velge fra ett til fem.'],
      ['svar', 'Svar på mobilen', 'Alle svarer på hvert spørsmål. På tallspørsmål holder det å være innenfor en femdel av skalaen.'],
      ['mist', 'Feil koster et liv', 'Feil svar eller ikke noe svar tar ett liv. Ville alle røket ut samtidig, mister ingen noe.'],
      ['klokker', 'Tida blir kortere', 'For hvert femte spørsmål blir det mindre tid til å svare.'],
      ['spok', 'Spøkelsene', '{Lag|Spillere} uten liv blir spøkelser. De velger {ett lag|én spiller} per spørsmål, og spøker på den mobilen i noen sekunder.'],
      ['pall', 'Vinneren', '{Laget|Den} som står igjen, vinner. De andre rangeres etter hvor lenge de holdt ut.'],
    ],
  },
  {
    id: 'bloff', navn: 'Bløffen', skjult: true, // tatt ut av valgene inntil videre
    inn: 'Skriv et falskt svar som høres sant ut, og finn det riktige blant løgnene. Dere må være minst tre {lag|spillere}, og det er best med fire eller flere.',
    steg: [
      ['tv', 'Les spørsmålet', 'Spørsmålet kommer på TV-en, uten alternativer.'],
      ['logn', 'Skriv en løgn', 'Skriv den før tida går ut. Skriver {dere|du} det riktige svaret, må {dere|du} finne på noe annet.'],
      ['bland', 'Finn sannheten', 'TV-en blander løgnene med det riktige svaret. Velg det {dere|du} tror på. {Deres|Din} egen løgn kan ikke velges.'],
      ['avslor', 'Avsløringen', 'Løgnene avsløres først, og sannheten kommer til slutt.'],
    ],
    poeng: '{Dere|Du} får 100 poeng for å finne sannheten og 50 for hver{t lag|} som går på løgnen {deres|din}.',
  },
  {
    id: 'hvem', navn: 'Hvem i rommet?',
    inn: 'Ingen fasit, bare meninger om hverandre. Dere må være minst tre {lag|spillere}.',
    steg: [
      ['pastand', 'Les spørsmålet', 'TV-en spør om hvem i rommet noe passer best på.'],
      ['stem', 'Stem på {et lag|noen}', 'Velg {laget|den} {dere|du} tror de fleste andre velger. Det er lov å stemme på seg selv.'],
      ['flertall', 'Flertallet vinner', 'Alle som stemte på {laget|den} med flest stemmer, får poeng. Står det likt på toppen, teller begge.'],
    ],
    poeng: '{Dere|Du} får 100 poeng for å være enig med flertallet. {Laget|Den} som får stemmene, får bare æren.',
  },
  {
    id: 'tegn', navn: 'Tegn og gjett',
    inn: '{Ett lag|Én spiller} tegner på mobilen, og resten gjetter. Alle får tegne like mange ganger. Dere må være minst to {lag|spillere}.',
    steg: [
      ['ord', 'Velg et ord', '{Laget|Den} som skal tegne, får tre ord: et lett, et middels og et vanskelig.'],
      ['tegning', 'Tegn', 'Tegningen vises på TV-en mens den blir til. Ingen bokstaver eller tall, og ikke si noe høyt.'],
      ['gjett', 'Gjett', 'De andre skriver på mobilen og kan gjette så mange ganger de vil. Små skrivefeil går bra.'],
      ['fart', 'Raskt er best', 'Riktig gjett gir alltid 50 poeng, og opptil 100 til for fart. Fartspoengene faller mest i starten.'],
    ],
    poeng: 'Tegneren får 50 poeng for hver{t lag|} som klarer det, men høyst 200.',
  },
];

sett($('regler'), FORMER.filter((f) => !f.skjult).map((f) => `<section id="${f.id}" class="kort" aria-labelledby="${f.id}-tittel">
  <h2 id="${f.id}-tittel">${f.navn}</h2>
  <p class="inn">${f.inn}</p>
  <ol class="steg">${f.steg.map(([bilde, tittel, tekst]) => `<li><div class="bilde" aria-hidden="true">${BILDE[bilde]()}</div><h3>${tittel}</h3><p>${tekst}</p></li>`).join('')}</ol>
  ${f.poeng ? `<p class="poengsum">${f.poeng}</p>` : ''}
</section>`).join(''));

const hold = () => holdPlass('header h1, #meny a', 'header p, #regler h2, .inn, .steg h3, .steg p, .poengsum');
hold();
addEventListener('resize', hold);

// Spillformen man leser om, er markert i menyen.
const lenker = [...document.querySelectorAll('#meny a')];
const marker = (id) => lenker.forEach((a) => (a.getAttribute('href') === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
const vakt = new IntersectionObserver((endret) => {
  const synlig = endret.filter((e) => e.isIntersecting).map((e) => e.target.id);
  if (synlig.length) marker(synlig[0]);
}, { rootMargin: '-35% 0px -60% 0px' });
document.querySelectorAll('#regler section').forEach((s) => vakt.observe(s));
