import { FIGUR, wordart } from '/figurer.js';
import { brukOrd } from '/ord.js';
import { trygg } from '/strom.js';
import { TEMAER, FORSTE_TEMA, delNavn } from '/temaer.js';
import { valgtTema } from '/valgttema.js';

// Designet og navnet som gjelder nå. Følger med i alt serveren sender.
export let tema = TEMAER[FORSTE_TEMA];
const rot = document.documentElement;

// Gir true når temaet ble byttet, så siden kan tegne det som ikke styres av CSS på nytt.
export function settTema(id) {
  if (rot.dataset.tema === id) return false;
  tema = TEMAER[id];
  rot.dataset.tema = id;
  const linje = document.querySelector('meta[name=theme-color]'); // adresselinja på mobilen
  if (linje) linje.content = getComputedStyle(rot).getPropertyValue('--morkrod').trim();
  return true;
}
export function brukTema(quiz, foran = '', bak = '') {
  document.title = `${foran}${quiz.navn}${bak}`;
  brukOrd(quiz.ord);
  return settTema(quiz.tema);
}

// Smakebitene man velger tema med, på forsiden og i lobbyen.
export const temaknapper = () => Object.entries(TEMAER).map(([id, x]) => `<button type="button" data-tema="${id}">${FIGUR[x.figurer[0]]}<span>${x.navn}</span></button>`).join('');
export const merkTema = (knapper, id) => { for (const b of knapper.children) b.setAttribute('aria-pressed', b.dataset.tema === id); };

const rettfram = (navn) => `<div class="rettfram">${trygg(navn)}</div>`;
export const tittel = (navn) => (tema.rolig ? rettfram(navn) : wordart(...delNavn(navn.toLocaleUpperCase('nb'))));
export const skilt = (navn) => (tema.rolig ? rettfram(navn) : wordart(navn));
// Figuren som passer til designet.
export const figur = (navn) => FIGUR[tema.bytt?.[navn] ?? navn];

// Siden er skjult til designet er kjent, så den ikke blinker i feil farger. Svarer ikke serveren, vises den likevel.
setTimeout(() => { if (!rot.dataset.tema) settTema(valgtTema); }, 1500);
