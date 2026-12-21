// Spillereglene for hver spillform, med små tegninger i samme strek som resten av quizen.
// Siden viser ingen fasit og trenger ikke vertskoden.
import { FIGUR, FLAMME } from '/figurer.js';
import { lagfarge, sett } from '/strom.js';
import { FORSTE_TEMA, TEMAER } from '/temaer.js';

const $ = (id) => document.getElementById(id);

// Gamemaster sender med designet, så siden ser ut som resten av kvelden.
const onsket = new URLSearchParams(location.search).get('tema');
const temaId = Object.hasOwn(TEMAER, onsket ?? '') ? onsket : FORSTE_TEMA;
document.documentElement.dataset.tema = temaId;
const FIG = TEMAER[temaId].figurer;
const figur = (i) => FIGUR[FIG[i % FIG.length]];

// ---------- tegningene ----------
const ALTERNATIVER = ['Sydney', 'Canberra', 'Melbourne', 'Perth'];
const ball = (i) => `<i class="ball" style="background:var(--f${i})">${'ABCD'[i]}</i>`;
const mobil = (innhold, topp = '') => `<div class="mobil">${topp ? `<p class="topp">${topp}</p>` : ''}${innhold}</div>`;
const buzz = (liten = false) => `<span class="buzz${liten ? ' liten' : ''}">Buzz!</span>`;

const KATEGORIER = ['Sport', 'Film', 'Mat', 'Musikk', 'Natur', 'Historie', 'Geografi', 'Spill', 'Kunst'];
// ruter: lagnummer (0, 1, 2) eller null. linje: rutene som lyser. valgt: ruta som blir valgt.
const sjakk = ({ ruter = [], linje = [], valgt = -1, kategorier = true } = {}) => `<div class="sjakkbilde">${KATEGORIER.map((k, i) => {
  const lag = ruter[i];
  if (lag != null) return `<span class="eid${linje.includes(i) ? ' vinn' : ''}" style="--lag:${lagfarge(lag + 1)}">${figur(lag)}</span>`;
  return `<span class="${i === valgt ? 'valgt' : ''}">${kategorier ? k : ''}</span>`;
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
  fart: () => `<div class="fart"><svg viewBox="0 0 200 100" preserveAspectRatio="none"><defs><linearGradient id="fartfarge"><stop offset="0" style="stop-color:var(--gull)"/><stop offset="1" style="stop-color:var(--rod)"/></linearGradient></defs><path d="M4 4L196 66V96H4Z" fill="url(#fartfarge)" stroke="#111" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><b class="hoy">150</b><b class="lav">50</b><span class="akse"><span>0 sek</span><span>20 sek</span></span></div>`,
  slider: () => `<div class="sliderbilde"><p>Hvor høyt er Eiffeltårnet?</p><div class="bane"><i class="sone"></i><i class="fasit"></i><b class="knott"></b></div><div class="ender"><span>100 m</span><span>500 m</span></div></div>`,
  flamme: () => `<div class="flammebilde"><span class="flamme">${FLAMME}<b>4</b></span><span class="bonus">+25</span></div>`,
  pall,
  jbrett: () => jbrett(),
  velg: () => mobil(jbrett('20'), 'Deres tur!'),
  buzzer: () => `<div class="buzzbilde">${buzz()}</div>`,
  pluss: () => `<div class="dombilde"><span class="riktig">${figur(0)}<b>+300</b></span><span class="feil">${figur(1)}<b>−300</b></span></div>`,
  skriv: () => `<div class="skrivbilde">${mobil('<span class="felt">kanbera</span><span class="send">Send</span>', 'Skriv svaret')}<div class="gmdom"><span class="ja">✓ Godkjenn</span><span class="nei">✗ Feil</span></div></div>`,
  sjakk: () => sjakk(),
  tur: () => `<div class="turbilde"><span class="merke" style="--lag:${lagfarge(1)}">${figur(0)}</span>${sjakk({ valgt: 4 })}</div>`,
  ta: () => sjakk({ ruter: [null, null, null, null, 0, null, null, 1, null] }),
  stjel: () => `<div class="stjelbilde">${buzz(true)}${sjakk({ ruter: [null, 1, null, null, 0, null, null, 1, null], linje: [1] })}</div>`,
  rad: () => sjakk({ ruter: [0, 1, null, 2, 0, 1, null, 2, 0], linje: [0, 4, 8] }),
  fullt: () => `<div class="fulltbilde">${sjakk({ ruter: [0, 1, 0, 0, 1, 1, 1, 0, 0] })}<p><span style="--lag:${lagfarge(1)}">5</span> mot <span style="--lag:${lagfarge(2)}">4</span></p></div>`,
};

// ---------- reglene ----------
const FORMER = [
  {
    id: 'felles', navn: 'Før dere starter',
    inn: 'Gjelder alle spillformene.',
    steg: [
      ['koden', 'Ett lag per mobil', 'Skann koden på TV-en. Skriv lagnavn, velg figur og laglyd.'],
      ['tv', 'Følg med på TV-en', 'Spørsmålene, brettet og poengtavla står på storskjermen.'],
      ['gm', 'Gamemaster styrer', 'Gamemaster velger spillform, går videre og kan gi eller ta 50 poeng.'],
    ],
  },
  {
    id: 'klassisk', navn: 'Klassisk quiz',
    inn: 'Alle lag svarer på hvert spørsmål samtidig. Raske svar gir mest.',
    steg: [
      ['tv', 'Les spørsmålet', 'Spørsmålet kommer på TV-en. Svarknappene åpner etter tre sekunder.'],
      ['svar', 'Svar på mobilen', 'Trykk på ett av de fire svarene. Dere får ett forsøk, og det kan ikke angres.'],
      ['fart', 'Raskt er best', 'Riktig svar gir 150 poeng med en gang og synker til 50 etter 20 sekunder. Feil svar gir 0.'],
      ['slider', 'Gjett tallet', 'Noen spørsmål har et tall som svar. Dra knappen dit dere tror. Nærmest får mest, og mer enn en femdel av skalaen unna gir 0.'],
      ['flamme', 'Streak', 'Etter tre riktige på rad tennes flammen. Fra det fjerde gir hvert riktige svar 25 ekstra, helt til laget bommer.'],
      ['pall', 'Vinneren', 'Poengene vises når fasiten kommer. Flest poeng etter siste spørsmål vinner.'],
    ],
  },
  {
    id: 'jeopardy', navn: 'Jeopardy',
    inn: 'Et brett med fem spørsmål i hver kategori, fra 100 til 500 poeng. Jo mer poeng, jo vanskeligere.',
    steg: [
      ['jbrett', 'Brettet', 'Kategoriene står øverst og poengene under. Spilte ruter blir tomme.'],
      ['velg', 'Velg rute', 'Laget som har tur, velger kategori og poeng på mobilen. Første lag trekkes.'],
      ['buzzer', 'Buzz!', 'Alle får en buzzer. Den åpner etter tre sekunder, og førstemann får svare.'],
      ['pluss', 'Pluss eller minus', 'Riktig svar gir poengene, og laget velger neste rute. Feil svar trekker like mye, og de andre kan buzze.'],
      ['skriv', 'Alternativer eller skrive selv', 'Gamemaster bestemmer før start. Skriver lagene svaret, dømmer gamemaster.'],
      ['pall', 'Vinneren', 'Når brettet er tomt, vinner laget med flest poeng. Poengene kan gå under null.'],
    ],
  },
  {
    id: 'bondesjakk', navn: 'Bondesjakk',
    inn: 'Tre på rad, men hver rute er et spørsmål. Brettet har ni ruter med hver sin kategori.',
    steg: [
      ['sjakk', 'Brettet', 'Ni ruter, og hver rute er en kategori.'],
      ['tur', 'Deres tur', 'Turen går på rundgang. Laget som har tur, velger rute og svarer først, uten buzzer.'],
      ['ta', 'Ta ruta', 'Riktig svar tar ruta. Den får lagets farge og figur.'],
      ['stjel', 'Stjel ruta', 'Feil svar åpner buzzeren for de andre, og riktig svar stjeler ruta. Tar ingen den, får den et nytt spørsmål neste gang.'],
      ['rad', 'Tre på rad', 'Vannrett, loddrett eller på skrå. Første lag med tre på rad vinner med en gang.'],
      ['fullt', 'Fullt brett', 'Blir brettet fullt uten tre på rad, vinner laget med flest ruter.'],
    ],
    poeng: 'Hver rute gir 100 poeng, og tre på rad gir 600 ekstra. Det er ingen minuspoeng.',
  },
];

sett($('regler'), FORMER.map((f) => `<section id="${f.id}" class="kort" aria-labelledby="${f.id}-tittel">
  <h2 id="${f.id}-tittel">${f.navn}</h2>
  <p class="inn">${f.inn}</p>
  <ol class="steg">${f.steg.map(([bilde, tittel, tekst]) => `<li><div class="bilde" aria-hidden="true">${BILDE[bilde]()}</div><h3>${tittel}</h3><p>${tekst}</p></li>`).join('')}</ol>
  ${f.poeng ? `<p class="poengsum">${f.poeng}</p>` : ''}
</section>`).join(''));

// Spillformen man leser om, er markert i menyen.
const lenker = [...document.querySelectorAll('#meny a')];
const marker = (id) => lenker.forEach((a) => (a.getAttribute('href') === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
const vakt = new IntersectionObserver((endret) => {
  const synlig = endret.filter((e) => e.isIntersecting).map((e) => e.target.id);
  if (synlig.length) marker(synlig[0]);
}, { rootMargin: '-35% 0px -60% 0px' });
document.querySelectorAll('#regler section').forEach((s) => vakt.observe(s));
