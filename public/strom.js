import { verdi } from '/poengregel.js';

// Felles for alle tre flatene: lytter på serveren og sender trykk tilbake.
export const ROLIG = matchMedia('(prefers-reduced-motion: reduce)');

export function lytt(sti, { vedTilstand, vedBrudd }) {
  let kilde;
  let timer;
  const start = () => {
    clearTimeout(timer);
    kilde?.close();
    kilde = new EventSource(sti);
    kilde.onmessage = (e) => {
      const t = JSON.parse(e.data);
      t.frist = t.igjenMs === null ? null : performance.now() + t.igjenMs;
      t.mottatt = performance.now();
      vedBrudd(false);
      vedTilstand(t);
    };
    kilde.onerror = () => {
      vedBrudd(true);
      // Noen mobiler gir opp etter dvale, så vi starter på nytt selv.
      clearTimeout(timer);
      timer = setTimeout(start, 1500);
    };
  };
  start();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && kilde.readyState !== 1) start(); });
  return () => { clearTimeout(timer); kilde.close(); };
}

export async function send(sti, data = {}, hoder = {}) {
  const r = await fetch(`/api/${sti}`, { method: 'POST', headers: { 'content-type': 'application/json', ...hoder }, body: JSON.stringify(data) });
  const svar = await r.json();
  if (!r.ok) throw new Error(svar.feil ?? 'Noe gikk galt.');
  return svar;
}

// Bytter bare innhold når det er endret, så animasjoner ikke starter på nytt.
export function sett(el, html) {
  if (el.__html === html) return false;
  el.__html = html;
  el.innerHTML = html;
  return true;
}

// Hva spørsmålet er verdt akkurat nå. Synker bare mens lagene kan svare.
export function verdtNaa(t) {
  const gaar = t.fase === 'svar';
  return verdi(t.regel, t.sporsmal.bruktMs + (gaar ? performance.now() - t.mottatt : 0));
}

export const trygg = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Viser nettleseren hvor de lange ordene i kategorinavnene kan deles når kolonnen er smal.
export const delbar = (navn) => navn.replace(/\b(jule|allmenn|vinter)(tradisjoner|kunnskap|natur|idrett)\b/gi, '$1\u00AD$2');
// Hvert lag får sin farge på Bondesjakk-brettet.
const LAGFARGER = ['#e2001a', '#1565c0', '#2e9e1f', '#ef7d00', '#8e24aa', '#00897b', '#d81b60', '#5d4037', '#3949ab', '#7c9a12'];
export const lagfarge = (nr) => LAGFARGER[(nr - 1) % LAGFARGER.length];
export const BOKSTAV = ['A', 'B', 'C', 'D'];
export const poeng = (n) => String(n).replace('-', '−');
