import { FIGUR, wordart } from '/figurer.js';
import { brukOrd } from '/ord.js';
import { trygg } from '/strom.js';
import { TEMAER, FORSTE_TEMA, delNavn } from '/temaer.js';

// Designet og navnet som gjelder nå. Følger med i alt serveren sender.
export let tema = TEMAER[FORSTE_TEMA];
const rot = document.documentElement;

// Gir true første gang og når temaet ble byttet, så siden kan tegne det som ikke styres av CSS på nytt.
let satt = null; // forst.js kan ha satt temaet på siden før vi kom hit
export function settTema(id) {
  if (satt === id) return false;
  satt = id;
  tema = TEMAER[id];
  rot.dataset.tema = id;
  rot.dataset.klar = '';
  const linje = document.querySelector('meta[name=theme-color]'); // adresselinja på mobilen
  if (linje) linje.content = getComputedStyle(rot).getPropertyValue('--morkrod').trim();
  return true;
}
export function brukTema(quiz, foran = '', bak = '') {
  document.title = `${foran}${quiz.navn}${bak}`;
  brukOrd(quiz.ord);
  if (!settTema(quiz.tema)) return false;
  // Temaet til rommet står i adressen, så siden starter i det neste gang den lastes. Se forst.js.
  const adresse = new URL(location.href);
  adresse.searchParams.set('tema', quiz.tema);
  history.replaceState(history.state, '', adresse);
  return true;
}

// Smakebitene man velger tema med, på forsiden og i lobbyen.
export const temaknapper = () => Object.entries(TEMAER).map(([id, x]) => `<button type="button" data-tema="${id}">${FIGUR[x.figurer[0]]}<span>${x.navn}</span></button>`).join('');
export const merkTema = (knapper, id) => { for (const b of knapper.children) b.setAttribute('aria-pressed', b.dataset.tema === id); };

// Vanlig tekst i stedet for WordArt. Den får samme linjer og like mye plass, så siden ligger stille når temaet byttes.
const rettfram = (...linjer) => `<div class="rettfram" style="--l:${Math.max(...linjer.map((l) => l.length))};aspect-ratio:1000/${linjer.length > 1 ? 420 : 240}">${linjer.map((l) => `<span>${trygg(l)}</span>`).join(' ')}</div>`;
export const tittel = (navn) => (tema.rolig ? rettfram(...delNavn(navn)) : wordart(...delNavn(navn.toLocaleUpperCase('nb'))));
export const skilt = (navn) => (tema.rolig ? rettfram(navn) : wordart(navn));
// Figuren som passer til designet.
export const figur = (navn) => FIGUR[tema.bytt?.[navn] ?? navn];

// Skriftene i temaene er ulikt brede. Tekstene får plassen de trenger i det bredeste temaet, så siden ligger stille
// når temaet byttes. Alt måles før nettleseren tegner, så ingen ser at temaene prøves.
const plasser = new Map();
export function holdPlass(bredde, hoyde = 'x-ingen') {
  for (const [velger, stil, maal] of [[bredde, 'minWidth', 'offsetWidth'], [hoyde, 'minHeight', 'offsetHeight']]) {
    const nokkel = (e) => [stil, innerWidth, e.tagName, e.id, e.className, e.textContent].join('|');
    const alle = [...document.querySelectorAll(velger)].filter((e) => e.offsetParent);
    const felt = (e) => (e.tagName === 'TD' ? 'height' : stil); // en tabellrute har ingen minstehøyde, men vokser fra høyden den får
    const nye = alle.filter((e) => !plasser.has(nokkel(e)));
    if (nye.length) {
      const her = rot.dataset.tema;
      const storst = nye.map(() => 0);
      for (const e of nye) e.style[felt(e)] = '';
      for (const id of Object.keys(TEMAER)) {
        rot.dataset.tema = id;
        nye.forEach((e, i) => { storst[i] = Math.max(storst[i], e[maal]); });
      }
      rot.dataset.tema = her;
      nye.forEach((e, i) => plasser.set(nokkel(e), storst[i] + 1)); // én ekstra piksel, for målene er rundet av
    }
    for (const e of alle) e.style[felt(e)] = `${plasser.get(nokkel(e))}px`;
  }
}

// Innholdet er skjult til serveren har svart, så ingen ser en halvferdig side. Drøyer svaret, vises siden likevel.
setTimeout(() => { rot.dataset.klar = ''; }, 1500);
