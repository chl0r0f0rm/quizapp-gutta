import { rensRom } from '/romkode.js';
import { valgtTema } from '/valgttema.js';

// Rommet siden hører til. Koden står i adressen: /ELG7 for deltakerne, ?rom=ELG7 for de andre skjermene.
export const rom = rensRom(new URLSearchParams(location.search).get('rom') ?? location.pathname.slice(1));
export const medRom = (sti, kode = rom) => (kode ? `${sti}${sti.includes('?') ? '&' : '?'}rom=${kode}` : sti);

// Nettleseren som lagde rommet, har nøkkelen til det. Da virker gamemaster også etter omlasting.
const LAGER = 'quiz-rom';
function mine() {
  try { return JSON.parse(localStorage.getItem(LAGER)) ?? {}; } catch { return {}; }
}
export const mineRom = () => Object.keys(mine());
export const nokkelTil = (kode) => mine()[kode] ?? '';
export const huskRom = (kode, nokkel) => localStorage.setItem(LAGER, JSON.stringify({ ...mine(), [kode]: nokkel }));
export function glemRom(kode) {
  const { [kode]: _, ...resten } = mine();
  try { localStorage.setItem(LAGER, JSON.stringify(resten)); } catch { /* ingenting var lagret */ }
}

export const nokkel = nokkelTil(rom);
export const vertshode = nokkel ? { 'x-romnokkel': nokkel } : {};

// Kjennemerket til denne nettleseren. Egne spørsmål følger det fra rom til rom.
export function vertsid() {
  let id = localStorage.getItem('quiz-vertsid');
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('quiz-vertsid', id);
  }
  return id;
}

// Rommet er stengt eller finnes ikke. Alt annet på siden er uten mening, så dette legger seg over.
export function visStengt() {
  if (rom) glemRom(rom);
  if (document.getElementById('stengt')) return;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  document.documentElement.dataset.tema ??= valgtTema;
  document.documentElement.dataset.klar = '';
  document.body.insertAdjacentHTML('beforeend', `<div id="stengt" role="alert"><div class="ramme">
    <h1>Rommet er stengt</h1><p>${rom ? `Rom ${rom} er avsluttet, eller så er koden feil.` : 'Du mangler en romkode.'}</p><a class="knapp" href="/">Til forsiden</a></div></div>`);
}
