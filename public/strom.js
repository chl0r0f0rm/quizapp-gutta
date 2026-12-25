import { ord } from '/ord.js';
import { verdi } from '/poengregel.js';
import { medRom, visStengt } from '/rom.js';

// Felles for alle tre flatene: lytter på serveren og sender trykk tilbake.
export const ROLIG = matchMedia('(prefers-reduced-motion: reduce)');

const STILLE = 6000; // ms uten livstegn før strømmen regnes som død. Serveren gir lyd hvert 2,5 sekund.
let vakt = null; // passer på at denne siden viser det serveren viser

// Alle nettfeil blir TypeError, også når svaret aldri kommer eller ikke er fra quizen.
async function hent(url, valg = {}, ms = 5000) {
  const stopp = new AbortController();
  const timer = setTimeout(() => stopp.abort(), ms);
  try {
    const r = await fetch(url, { ...valg, cache: 'no-store', signal: stopp.signal });
    return { ok: r.ok, data: JSON.parse(await r.text()) };
  } catch {
    throw new TypeError('Får ikke kontakt med quizen.');
  } finally { clearTimeout(timer); }
}

// Strømmen kan dø uten at nettleseren sier fra: etter dvale, når mobilen bytter nett, eller når noe på veien
// holder den igjen. Derfor sjekker vi selv, kobler til på nytt, og henter tilstanden på vanlig måte imens.
export function lytt(sti, { vedTilstand, vedBrudd, vedStrek }) {
  sti = medRom(sti);
  const side = `${sti.includes('?') ? '&' : '?'}side=${Math.random().toString(36).slice(2)}`;
  let kilde;
  let av = false;
  let okt = null; // serveren vi snakker med, og den siste endringen vi har vist
  let v = -1;
  let frist = null;
  let lever = false; // har strømmen gitt lyd siden den ble åpnet?
  let sist = 0; // siste livstegn
  let startet = 0;
  let forsok = 0;
  let hentet = 0;
  let henter = null;

  const ta = (t, fraStrom) => {
    if (av) return;
    const naa = performance.now();
    const ny = t.igjenMs === null ? null : naa + t.igjenMs;
    // Det som kommer for sent, skal ikke skru skjermen eller klokka tilbake.
    if (t.okt === okt && (t.v < v || (t.v === v && frist !== null && ny >= frist))) return;
    const nyServer = okt !== null && t.okt !== okt;
    okt = t.okt; v = t.v; frist = ny;
    if (nyServer && !fraStrom) start(); // strømmen henger igjen på den gamle
    t.frist = ny;
    t.mottatt = naa;
    try { vedTilstand(t); } catch (e) { console.error(e); }
  };
  const oppdater = () => {
    hentet = Date.now();
    henter ??= hent(sti.replace('/api/strom', '/api/tilstand'), {}, 3000)
      .then(({ ok, data }) => {
        if (data.borte) return stengt();
        if (!ok) throw new TypeError(data.feil);
        if (av) return;
        vedBrudd(false);
        ta(data, false);
      })
      .catch(() => { if (!av) vedBrudd(true); })
      .finally(() => { henter = null; });
  };
  const start = () => {
    kilde?.close();
    startet = hentet = Date.now();
    lever = false;
    kilde = new EventSource(sti + side);
    const liv = () => { sist = Date.now(); lever = true; forsok = 0; if (!av) vedBrudd(false); };
    kilde.onmessage = (e) => { liv(); ta(JSON.parse(e.data), true); };
    kilde.addEventListener('puls', (e) => { liv(); sjekk(JSON.parse(e.data)); });
    // Tegningen i Tegn og gjett kommer i egne biter.
    if (vedStrek) kilde.addEventListener('strek', (e) => { liv(); vedStrek(JSON.parse(e.data)); });
    kilde.addEventListener('stengt', () => stengt());
    kilde.onerror = () => { kilde.close(); lever = false; oppdater(); };
  };
  // Serveren sier hvor langt den er kommet. Er vi bakpå, og det ikke retter seg med en gang, henter vi selv.
  const bakpaa = (x) => !av && x.v !== undefined && (x.okt !== okt || x.v > v);
  const sjekk = (x) => {
    if (bakpaa(x)) setTimeout(() => { if (bakpaa(x)) { oppdater(); if (Date.now() - sist > STILLE / 2) start(); } }, 400);
  };
  const tikk = setInterval(() => {
    const naa = Date.now();
    if (!lever) {
      const lukket = kilde.readyState === 2;
      if (naa - startet > (lukket ? 1500 : Math.min(30000, STILLE * 2 ** forsok))) { if (!lukket) forsok++; start(); }
      if (naa - hentet >= 1500) oppdater();
    } else if (naa - sist > STILLE) { start(); oppdater(); }
    // Tida er ute, men ingenting har skjedd.
    else if (frist !== null && performance.now() > frist + 700 && naa - hentet >= 1500) oppdater();
  }, 500);
  // Tilbake fra dvale, en annen app eller et annet nett: se etter med en gang.
  const vaakn = (e) => {
    if (document.hidden || (e.type === 'pageshow' && !e.persisted)) return;
    forsok = 0;
    if (!lever || Date.now() - sist > STILLE / 2) start();
    oppdater();
  };
  const vekkere = [[document, 'visibilitychange'], [window, 'online'], [window, 'pageshow']];
  for (const [hva, naar] of vekkere) hva.addEventListener(naar, vaakn);

  start();
  const min = vakt = { sjekk };
  function slutt() {
    av = true;
    if (vakt === min) vakt = null;
    clearInterval(tikk);
    kilde.close();
    for (const [hva, naar] of vekkere) hva.removeEventListener(naar, vaakn);
  }
  function stengt() {
    if (av) return;
    slutt();
    visStengt();
  }
  return slutt;
}

// forsok: så mange ganger vi prøver når nettet svikter. Bare for det serveren tåler å få to ganger.
export async function send(sti, data = {}, hoder = {}, forsok = 1) {
  for (let i = 1; ; i++) {
    try {
      const { ok, data: svar } = await hent(medRom(`/api/${sti}`), { method: 'POST', headers: { 'content-type': 'application/json', ...hoder }, body: JSON.stringify(data) }, forsok > 1 ? 3000 : 8000);
      if (svar.borte) visStengt();
      if (!ok) throw new Error(svar.feil ?? 'Noe gikk galt.');
      vakt?.sjekk(svar);
      return svar;
    } catch (e) {
      if (!(e instanceof TypeError) || i >= forsok) throw e;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

// Bytter bare innhold når det er endret, så animasjoner ikke starter på nytt.
// Her velges også mellom «lag» og «spillere», se ord.js.
export function sett(el, tekst) {
  const html = ord(tekst);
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

export const trygg = (s) => String(s).replace(/[&<>"'{|}]/g, (c) => `&#${c.charCodeAt(0)};`);
// Viser nettleseren hvor de lange ordene i kategorinavnene kan deles når kolonnen er smal.
export const delbar = (navn) => navn.replace(/\b(jule|allmenn|vinter)(tradisjoner|kunnskap|natur|idrett)\b/gi, '$1\u00AD$2');
// På de store Bondesjakk-brettene er rutene så smale at flere av ordene må kunne deles.
const DELES = /(verdens|barndoms|frilufts|hoved|jule|pop|dyre|geo|tekno|viten|opp|mys|vinter|tradi)(rekorder|minner|liv|steder|historie|musikk|kultur|riket|grafi|logi|skap|ussing|terier|mat|bord|filmer|sjoner)\b/gi;
export const smalt = (navn) => delbar(navn).replace(DELES, '$1\u00AD$2').replace('/', '/\u200B');
// Bokstavene i den lengste biten, så skriften kan gjøres så stor som ruta tåler.
export const lengst = (navn) => Math.max(5, ...navn.replace(/\u00AD/g, '- ').replace(/-/g, '- ').split(/[ \u200B]+/).map((o) => o.length));
// Hvert lag får sin farge på Bondesjakk-brettet.
const LAGFARGER = ['#e2001a', '#1565c0', '#2e9e1f', '#ef7d00', '#8e24aa', '#00897b', '#d81b60', '#5d4037', '#3949ab', '#7c9a12'];
export const lagfarge = (nr) => LAGFARGER[(nr - 1) % LAGFARGER.length];
export const BOKSTAV = ['A', 'B', 'C', 'D'];
export const poeng = (n) => String(n).replace('-', '−');
