import { wordart } from '/figurer.js';
import { brukOrd } from '/ord.js';
import { TEMAER, FORSTE_TEMA, delNavn } from '/temaer.js';

// Designet og navnet som gjelder nå. Følger med i alt serveren sender.
export let tema = TEMAER[FORSTE_TEMA];
const rot = document.documentElement;

// Gir true når designet ble byttet, så siden kan tegne det som ikke styres av CSS på nytt.
export function brukTema(quiz, foran = '', bak = '') {
  document.title = `${foran}${quiz.navn}${bak}`;
  brukOrd(quiz.ord);
  if (rot.dataset.tema === quiz.tema) return false;
  tema = TEMAER[quiz.tema];
  rot.dataset.tema = quiz.tema;
  return true;
}

export const tittel = (navn) => wordart(...delNavn(navn.toLocaleUpperCase('nb')));

// Siden er skjult til designet er kjent, så den ikke blinker i feil farger. Svarer ikke serveren, vises den likevel.
setTimeout(() => { rot.dataset.tema ??= FORSTE_TEMA; }, 1500);
