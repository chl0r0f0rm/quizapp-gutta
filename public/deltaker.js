import '/kreverrom.js';
import { rom } from '/rom.js';
import { FIGUR, FIGURNAVN, FLAMME, flamme } from '/figurer.js';
import { tema, brukTema, figur, holdPlass, tittel } from '/tema.js';
import * as lyd from '/lyd.js';
import { avstand, paaSkalaen, tallTekst } from '/poengregel.js';
import { hjerter, paaRad } from '/moduser.js';
import { ord } from '/ord.js';
import * as modus from '/deltaker-moduser.js';
import { delbar, lagfarge, lengst, lytt, smalt, send, sett, trygg, poeng, BOKSTAV, ROLIG } from '/strom.js';

const $ = (id) => document.getElementById(id);
const NOKKEL = 'julequiz-for-gutta';

let id = null;
// Mobilen husker hvem du er i dette rommet. I et nytt rom begynner du på nytt.
try { const jeg = JSON.parse(localStorage.getItem(NOKKEL)); if (jeg?.rom === rom) id = jeg.id; } catch { /* privat modus: da må man logge inn på nytt ved omlasting */ }
const husk = (v) => { id = v; try { v ? localStorage.setItem(NOKKEL, JSON.stringify({ rom, id: v })) : localStorage.removeItem(NOKKEL); } catch { /* samme */ } };

let t = null;
let stopp = null;
let sendt = null; // { runde, valg }: vises med en gang, før serveren har svart
let visteReaksjon = 0;

const start = Math.floor(Math.random() * 6);
function tegnInngang(quiz) {
  brukTema(quiz);
  sett($('logo'), tittel(quiz.navn));
  sett($('figurer'), tema.figurer.map((k, i) =>
    `<label><input type="radio" name="figur" value="${k}" aria-label="${FIGURNAVN[k]}" ${i === start ? 'checked' : ''}>${FIGUR[k]}</label>`).join(''));
  holdPlass('#inngang legend', '#inngang > label, #inngang legend');
}

// Lytter også før laget er med, så navnet og designet følger gamemaster.
function visInngang() {
  stopp?.();
  stopp = lytt('/api/strom?rolle=inngang', { vedTilstand: (ny) => tegnInngang(ny.quiz), vedBrudd: () => {} });
  husk(null);
  $('spill').hidden = true;
  $('inngang').hidden = false;
}

$('inngang').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('feil').textContent = '';
  try {
    const { id: ny } = await send('bli-med', { navn: $('navn').value, figur: new FormData(e.target).get('figur') });
    husk(ny);
    document.activeElement?.blur();
    koble();
  } catch (f) {
    $('feil').textContent = f instanceof TypeError ? 'Får ikke kontakt med quizen. Er du på riktig wifi?' : f.message;
  }
});

function koble() {
  stopp?.();
  stopp = lytt(`/api/strom?id=${encodeURIComponent(id)}`, {
    vedTilstand: (ny) => {
      if (!ny.meg) return visInngang(); // fjernet av verten, eller serveren er startet på nytt
      t = ny;
      modus.oppdater(t, id, tegn);
      brukTema(t.quiz);
      $('inngang').hidden = true;
      $('spill').hidden = false;
      tegn();
    },
    vedBrudd: (b) => { $('brudd').hidden = !b; },
    vedStrek: modus.vedStrek,
  });
}

// Svarknappene har bokstaven på en julekule, en treskive, en ballong, en studiolampe eller et påskeegg.
const bokstavtegn = (bokstav) => `<text x="50" y="86" text-anchor="middle" font-size="50" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke">${bokstav}</text></svg>`;
const FORM = {
  hytta: (farge) => `<circle cx="50" cy="68" r="46" fill="#7a4a22" stroke="#2e1a0d" stroke-width="4"/><circle cx="50" cy="68" r="39" fill="#e8bf83"/><circle cx="50" cy="68" r="32" fill="${farge}" stroke="#b07a3e" stroke-width="3"/>`,
  nyttar: (farge) => `<path d="M50 104c-8 4 6 6 0 12" fill="none" stroke="#111" stroke-width="3"/><path d="M50 98l-8 10h16z" fill="${farge}" stroke="#111" stroke-width="4"/><path d="M8 56C8 28 26 14 50 14s42 14 42 42c0 24-22 42-42 44C30 98 8 80 8 56z" fill="${farge}" stroke="#111" stroke-width="4"/><path d="M22 46c2-10 8-16 16-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  show: (farge) => `<rect x="5" y="23" width="90" height="90" rx="22" fill="#fff0b8" stroke="#33190c" stroke-width="4"/><rect x="15" y="33" width="70" height="70" rx="14" fill="${farge}" stroke="#33190c" stroke-width="4"/>`,
  jobb: (farge) => `<rect x="10" y="28" width="80" height="80" rx="16" fill="${farge}"/>`,
  paske: (farge) => `<path d="M50 6c24 0 44 36 44 64 0 27-19 43-44 43S6 97 6 70C6 42 26 6 50 6z" fill="${farge}" stroke="#2d1650" stroke-width="5"/><path d="M22 34l9 7 9-7 10 7 10-7 9 7 9-7M14 99q9-8 18 0t18 0 18 0 18 0" fill="none" stroke="#ffe14d" stroke-width="5" stroke-linejoin="round"/>`,
};
const kule = (bokstav, i) => {
  const form = FORM[t.quiz.tema];
  return form ? `<svg viewBox="0 0 100 116" aria-hidden="true">${form(`var(--f${i})`)}${bokstavtegn(bokstav)}` : julekule(bokstav, i);
};
const julekule = (bokstav, i) => `<svg viewBox="0 0 100 116" aria-hidden="true"><circle cx="50" cy="9" r="6" fill="none" stroke="#ffd500" stroke-width="4"/><path d="M38 14h24v12H38z" fill="#ffd500" stroke="#111" stroke-width="4"/><circle cx="50" cy="68" r="43" fill="${['#ff1030', '#00a13a', '#2f6bff', '#d01fc0'][i]}" stroke="#111" stroke-width="5"/><ellipse cx="32" cy="46" rx="11" ry="6" transform="rotate(-38 32 46)" fill="#fff" opacity=".8"/>${bokstavtegn(bokstav)}`;
const valgknapper = (laast) => `<div class="valg ${laast ? 'laast' : ''}">${t.sporsmal.alternativer.map((a, i) => `<button data-svar="${i}" ${laast || t.sporsmal.feilValg?.includes(i) ? 'disabled' : ''}>${kule(BOKSTAV[i], i)}<span>${trygg(a)}</span></button>`).join('')}</div>`;
const bilde = (f) => `<div class="stor">${figur(f)}</div>`;
const flammebilde = (slukket) => `<div class="stor${slukket ? ' slukket' : ''}">${FLAMME}</div>`;

// ---------- slider: lagene gjetter et tall ----------
// Den er lik før og etter at svarene åpner, så de som alt har fingeren på, ikke mister taket.
let gjett = null; // { runde, v, rort }
const hoppene = ({ min, maks, steg }) => ((maks - min) / steg >= 40 ? [-10, -1, 1, 10] : [-1, 1]);
const skyver = () => {
  const s = t.sporsmal.slider;
  const { min, maks, steg, enhet } = s;
  const hopp = hoppene(s).map((n) => `<button data-hopp="${n}" aria-label="${trygg(tallTekst(avstand(n * steg, 0), enhet))} ${n < 0 ? 'mindre' : 'mer'}">${n < 0 ? '−' : '+'}${trygg(tallTekst(avstand(n * steg, 0)))}</button>`).join('');
  return `<div class="gjetting" data-runde="${t.runde}"><output id="gjettet"></output>
    <div id="skyver" role="slider" tabindex="0" aria-label="{Deres|Din} gjetning" aria-valuemin="${min}" aria-valuemax="${maks}"><div class="bane"><i></i><s></s><s></s><b></b></div></div>
    <div class="ender"><span>${trygg(tallTekst(min, enhet))}</span><span>${trygg(tallTekst(maks, enhet))}</span></div>
    <div class="finjuster${10 * steg >= 1000 ? ' lange' : ''}">${hopp}</div>
    <button class="knapp" data-lever disabled>Vent …</button></div>`;
};
const kanGjette = () => !!t?.sporsmal?.slider && ['les', 'svar'].includes(t.fase) && !!$('skyver');
function visGjett() {
  const el = $('skyver');
  if (!el || !t.sporsmal?.slider) return;
  const s = t.sporsmal.slider;
  if (gjett?.runde !== t.runde) gjett = { runde: t.runde, v: paaSkalaen(s, (s.min + s.maks) / 2), rort: false };
  const andel = `${((gjett.v - s.min) / (s.maks - s.min)) * 100}%`;
  el.querySelector('i').style.width = el.querySelector('b').style.left = andel;
  $('gjettet').textContent = tallTekst(gjett.v, s.enhet);
  el.setAttribute('aria-valuenow', gjett.v);
  el.setAttribute('aria-valuetext', tallTekst(gjett.v, s.enhet));
  const lever = document.querySelector('[data-lever]');
  lever.disabled = t.fase !== 'svar';
  lever.textContent = lever.disabled ? 'Vent …' : 'Lever svaret';
}
function settGjett(v) {
  if (!kanGjette()) return;
  gjett.v = paaSkalaen(t.sporsmal.slider, v);
  gjett.rort = true;
  visGjett();
}

// Hele ruta tar imot fingeren, ikke bare knotten. Et trykk på streken flytter knotten dit.
// Tar man i knotten eller andre steder i ruta, følger den fingeren uten å hoppe først.
const NAER = 44; // px fra knotten som regnes som å ta i den
const SLIPP = { ms: 120, px: 10 }; // så lite ruller fingeren når den løftes, og det skal ikke flytte tallet
let tak = null; // { id, el, x, y, dx, dy, fra, spor }
$('flate').addEventListener('pointerdown', (e) => {
  const rute = e.target.closest('.gjetting');
  if (!rute || (tak && !e.isPrimary) || e.button > 0 || e.target.closest('button') || !kanGjette()) return;
  e.preventDefault(); // ellers kan mobilen begynne å merke tekst
  const midt = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // Endene måles på skjermen, så det stemmer også når skjermen er snudd eller et spøkelse har vært på besøk.
  const [[ax, ay], [bx, by]] = [...rute.querySelectorAll('.bane s')].map(midt);
  const [kx, ky] = midt(rute.querySelector('.bane b'));
  const { min, maks } = t.sporsmal.slider;
  const lengde = (bx - ax) ** 2 + (by - ay) ** 2;
  if (!lengde) return;
  tak = { id: e.pointerId, runde: t.runde, x: e.clientX, y: e.clientY, dx: (bx - ax) / lengde * (maks - min), dy: (by - ay) / lengde * (maks - min), fra: gjett.v, spor: [] };
  if (e.target.closest('#skyver') && Math.hypot(e.clientX - kx, e.clientY - ky) > NAER) {
    tak.fra = Math.min(maks, Math.max(min, min + (e.clientX - ax) * tak.dx + (e.clientY - ay) * tak.dy));
    settGjett(tak.fra);
  }
  tak.spor.push({ tid: e.timeStamp, x: e.clientX, y: e.clientY, v: gjett.v });
  try { rute.setPointerCapture(e.pointerId); } catch { /* fingeren er alt borte */ }
  rute.classList.add('drar');
});
$('flate').addEventListener('pointermove', (e) => {
  if (e.pointerId !== tak?.id) return;
  if (tak.runde !== t.runde) return slipp();
  settGjett(tak.fra + (e.clientX - tak.x) * tak.dx + (e.clientY - tak.y) * tak.dy);
  tak.spor.push({ tid: e.timeStamp, x: e.clientX, y: e.clientY, v: gjett.v });
  if (tak.spor.length > 60) tak.spor.shift();
});
function slipp(e) {
  if (e && e.pointerId !== tak?.id) return;
  if (e?.type === 'pointerup' && tak.runde === t.runde) {
    // Tallet som sto der rett før fingeren ble løftet, er det spilleren så.
    const for_ = tak.spor.findLast((p) => e.timeStamp - p.tid >= SLIPP.ms);
    if (for_ && Math.hypot(e.clientX - for_.x, e.clientY - for_.y) <= SLIPP.px) settGjett(for_.v);
  }
  tak = null;
  document.querySelector('.gjetting.drar')?.classList.remove('drar');
}
for (const h of ['pointerup', 'pointercancel', 'lostpointercapture']) $('flate').addEventListener(h, slipp);

// Pluss og minus: ett hakk med en gang, og videre så lenge knappen holdes inne.
let holder = 0;
const hoppMed = (knapp) => settGjett(gjett.v + Number(knapp.dataset.hopp) * t.sporsmal.slider.steg);
const slippKnapp = () => { clearTimeout(holder); holder = 0; };
$('flate').addEventListener('pointerdown', (e) => {
  const knapp = e.target.closest('[data-hopp]');
  if (!knapp || e.button > 0 || !kanGjette()) return;
  slippKnapp();
  hoppMed(knapp);
  const igjen = () => { if (!knapp.isConnected || !kanGjette()) return slippKnapp(); hoppMed(knapp); holder = setTimeout(igjen, 90); };
  holder = setTimeout(igjen, 450);
});
for (const h of ['pointerup', 'pointercancel', 'blur']) addEventListener(h, slippKnapp);
$('flate').addEventListener('keydown', (e) => {
  const retning = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
  if (!retning || !e.target.closest('#skyver')) return;
  e.preventDefault();
  settGjett(gjett.v + retning * t.sporsmal.slider.steg);
});
// Går tida ut mens noen fortsatt drar, leveres tallet de står på.
setInterval(() => {
  if (t?.fase === 'svar' && t.sporsmal.slider && gjett?.runde === t.runde && gjett.rort && t.frist - performance.now() < 700) lever(gjett.v);
}, 150);

// ---------- Jeopardy: velg rute, trykk på buzzeren, svar ----------
let buzzet = null; // spørsmålet vi nettopp trykket på, før serveren har svart
// Buzzeren kommer på samme sted som ruta man nettopp valgte. Ekstra trykk på ruta skal ikke telle som et buzz,
// så hos den som valgte, åpner den når fingeren har vært rolig litt.
const EKSTRATRYKK = { minst: 500, stille: 350, maks: 1000 }; // ms
let valgteRute = false;
let buzzFra = 0; // trykk før dette teller ikke
let buzzSenest = 0;
function stengBuzzer(til) {
  buzzFra = Math.min(buzzSenest, Math.max(buzzFra, til));
  setTimeout(tegn, buzzFra - performance.now() + 5);
}
function nyligValgt() {
  if (valgteRute) { valgteRute = false; buzzSenest = performance.now() + EKSTRATRYKK.maks; stengBuzzer(performance.now() + EKSTRATRYKK.minst); }
  return performance.now() < buzzFra;
}
const buzzerAapen = () => t?.fase === 'buzz' || (t?.fase === 'les' && !!t.jeopardy && t.sporsmal.ord.vist < t.sporsmal.ord.antall);
const rutevalg = () => `<div class="ruter">${t.jeopardy.brett.map((k, i) => `<section><h2>${trygg(k.navn)}</h2><div>${k.ruter.map((v, r) => `<button data-rute="${i}-${r}" ${v ? '' : 'disabled'} aria-label="${trygg(k.navn)} for ${(r + 1) * 100}">${v ?? ''}</button>`).join('')}</div></section>`).join('')}</div>`;
const buzzer = (aapen) => `<button id="buzzer" ${aapen ? '' : 'disabled'}><span class="meme">${aapen ? 'Buzz!' : 'Vent …'}</span></button>`;
const skjema = () => `<form id="skriv" data-runde="${t.runde}"><label for="skrevet">Svaret {deres|ditt}</label><input id="skrevet" maxlength="60" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" required><button class="knapp">Send svaret</button></form>`;

// Mange hamrer på buzzeren, og svarene kommer på samme sted. Etter et buzz er de derfor låst til fingeren har vært rolig litt.
// Ellers velger neste trykk et svar av seg selv.
const RO = { minst: 600, stille: 450 }; // ms etter at svarene kom, og etter det siste trykket
let laas = null; // { runde, til, ur }. til er null fra buzzet til svarene kommer
let gammeltTrykk = false; // fingeren traff skjermen før svarene åpnet
// naar er tida fingeren traff skjermen. En treg mobil kan behandle trykket lenge etterpå, når låsen alt har åpnet.
const svarLaast = (naar = performance.now()) => laas?.runde === t.runde && laas.til !== null && naar < laas.til;
function hold(til) {
  laas.til = Math.max(laas.til ?? 0, til);
  clearTimeout(laas.ur);
  laas.ur = setTimeout(tegn, laas.til - performance.now() + 5);
}
function svarvalg() {
  if (laas?.runde === t.runde && laas.til === null) hold(performance.now() + RO.minst);
  return svarLaast() ? ['Løft fingeren, så åpner svarene', valgknapper(true)] : ['Hva svarer {dere|du}?', valgknapper(false)];
}

// Bondesjakk: brettet. Bare laget som har tur, kan trykke.
const rutenavn = (navn) => (t.jeopardy.side > 3 ? smalt : delbar)(navn);
const sjakkvalg = (kan) => `<div class="sjakkvalg${t.jeopardy.side > 3 ? ' tett' : ''}" style="--side:${t.jeopardy.side}">${t.jeopardy.ruter.map((r, i) => (r.eier
  ? `<button disabled style="--lag:${lagfarge(r.eier.nr)}" aria-label="${trygg(r.navn)}: tatt av ${trygg(r.eier.navn)}">${FIGUR[r.eier.figur]}</button>`
  : `<button data-rute="${i}-0" ${kan ? '' : 'disabled'}><span style="--l:${lengst(rutenavn(r.navn))}">${trygg(rutenavn(r.navn))}</span></button>`)).join('')}</div>`;

// Det som er annerledes i Bondesjakk. Resten (dommen og resultatet) er som i Jeopardy.
function sjakkInnhold() {
  const { meg, sporsmal: s, fase, jeopardy: j } = t;
  const svar = `Riktig svar: ${trygg(s?.fasitTekst ?? '')}`;
  switch (fase) {
    case 'brett':
      if (j.ferdig) return [j.linje ? `${paaRad(j.rad)}!` : 'Brettet er fullt', 'Resultatet kommer straks', sjakkvalg(false)];
      if (meg.velger) return ['{Deres|Din} tur!', `Velg rute. ${paaRad(j.rad)} vinner`, sjakkvalg(true)];
      return [j.velger ? `${trygg(j.velger.navn)} velger` : 'Venter på neste rute', 'Er svaret feil, kan {dere|du} stjele ruta', sjakkvalg(false)];
    case 'les': return ['Les på TV-en', meg.velger ? '{Dere|Du} svarer først' : `${trygg(j.velger?.navn ?? 'De andre')} svarer først`, meg.velger ? bilde(meg.figur) : buzzer(false)];
    case 'buzz':
      if (meg.brukt) return ['Feil svar', 'Nå får de andre prøve', bilde(tema.reaksjon.feil.at(-1))];
      return ['Stjel ruta!', 'Riktig svar tar den', buzzer(buzzet !== t.runde)];
    case 'prov':
      if (meg.svarer) {
        const topp = s.bommet.length ? '{Dere|Du} var først!' : '{Deres|Din} tur!';
        return j.skriv ? [topp, 'Skriv svaret', skjema()] : [topp, ...svarvalg()];
      }
      return [`${trygg(s.svarer?.navn ?? '')} svarer`, meg.brukt ? '{Dere|Du} har brukt forsøket' : 'Er svaret feil, kan {dere|du} stjele ruta', meg.brukt ? bilde(s.svarer?.figur ?? meg.figur) : buzzer(false)];
    case 'fasit':
      if (meg.riktig) return [trygg(meg.mobil), j.linje ? `${paaRad(j.rad)}! {Dere|Du} vant` : 'Ruta er {deres|din}', bilde('gris')];
      if (meg.brukt) return [trygg(meg.mobil), svar, bilde(tema.reaksjon.feil.at(-1))];
      return [s.vinner ? `${trygg(s.vinner.navn)} tok ruta` : 'Ingen tok ruta', svar, bilde(s.vinner ? meg.figur : 'krekel')];
    default: return null;
  }
}

function jeopardyInnhold() {
  const { meg, sporsmal: s, fase, jeopardy: j } = t;
  if (j.form === 'bondesjakk') { const x = sjakkInnhold(); if (x) return x; }
  const deres = `${poeng(meg.fikk)} poeng`;
  switch (fase) {
    case 'brett':
      if (meg.velger) return ['{Deres|Din} tur!', 'Velg kategori og poeng', rutevalg()];
      return [j.velger ? `${trygg(j.velger.navn)} velger` : 'Venter på neste rute', 'Gjør buzzerfingeren klar', bilde(meg.figur)];
    case 'les': // spørsmålet kommer ord for ord på TV-en
    case 'buzz':
      if (meg.brukt) return ['Feil svar', `${deres}. Nå får de andre prøve`, bilde(tema.reaksjon.feil.at(-1))];
      return ['Kan {dere|du} den?', `Riktig gir +${s.verdi}, feil gir −${s.verdi}`, buzzer(buzzet !== t.runde && !nyligValgt())];
    case 'prov':
      if (meg.svarer) return j.skriv ? ['{Dere|Du} var først!', 'Skriv svaret', skjema()] : ['{Dere|Du} var først!', ...svarvalg()];
      return [s.svarer ? `${trygg(s.svarer.navn)} svarer` : '', meg.brukt ? '{Dere|Du} har brukt forsøket' : 'Er svaret feil, kan {dere|du} buzze', bilde(s.svarer?.figur ?? meg.figur)];
    case 'dom': return [meg.svarer ? 'Levert!' : `${trygg(s.svarer?.navn ?? '')} har svart`, `«${trygg(s.skrevet)}». <br>Gamemaster dømmer`, bilde(s.svarer?.figur ?? meg.figur)];
    case 'fasit': {
      const svar = `Riktig svar: ${trygg(s.fasitTekst)}`;
      if (meg.riktig) return [trygg(meg.mobil), `+${meg.fikk} poeng. {Dere|Du} velger neste rute`, bilde('gris')];
      if (meg.brukt) return [trygg(meg.mobil), `${deres}. <br>${svar}`, bilde(tema.reaksjon.feil.at(-1))];
      return [s.vinner ? `${trygg(s.vinner.navn)} tok den` : 'Ingen tok den', svar, bilde(s.vinner ? meg.figur : 'krekel')];
    }
    default: return null; // resultatet er likt i begge spillformene
  }
}

function buzz(naar = performance.now()) {
  if (!buzzerAapen() || t.meg.brukt || buzzet === t.runde || naar < buzzFra) return;
  const { nr, runde } = t;
  buzzet = runde;
  laas = { runde, til: null };
  if (!ROLIG.matches) navigator.vibrate?.(40);
  send('buzz', { id, nr, runde }, {}, 3).catch(() => {}).finally(() => setTimeout(() => { if (buzzet === runde) { buzzet = null; tegn(); } }, 400));
}
// Trykket teller idet fingeren treffer, ikke når den slippes.
$('flate').addEventListener('pointerdown', (e) => {
  if (e.timeStamp < buzzFra) return stengBuzzer(e.timeStamp + EKSTRATRYKK.stille);
  const paaBuzzer = !!e.target.closest('#buzzer');
  gammeltTrykk = paaBuzzer || svarLaast(e.timeStamp);
  if (paaBuzzer) buzz(e.timeStamp);
  else if (gammeltTrykk) { hold(e.timeStamp + RO.stille); tegn(); }
});

function sendSkrevet() {
  const tekst = $('skrevet')?.value.trim();
  if (!tekst || t.fase !== 'prov' || !t.meg.svarer || sendt) return;
  leverSvar({ runde: t.runde, valg: null }, { tekst });
}
$('flate').addEventListener('submit', (e) => { e.preventDefault(); if (!modus.vedSkjema(e.target)) sendSkrevet(); });
// Går tida ut, sendes det som står i feltet.
setInterval(() => { if (t?.jeopardy?.skriv && t.fase === 'prov' && t.meg.svarer && t.frist - performance.now() < 700) sendSkrevet(); }, 150);

// Returnerer [beskjed, underbeskjed, flate]
const innhold = () => (t.modus ? modus.modusInnhold(vanligInnhold) : vanligInnhold());
function vanligInnhold() {
  const jeopardy = t.jeopardy && jeopardyInnhold();
  if (jeopardy) return jeopardy;
  const { meg, sporsmal: s, fase, reaksjon: r } = t;
  switch (fase) {
    case 'lobby': return ['Velg {laglyd|lyden din}', 'Den spilles på TV-en når {dere|du} svarer', `<div class="lyder">${Array.from({ length: t.antallLyder }, (_, i) => `<button data-lyd="${i}">Lyd ${i + 1}</button>`).join('')}</div>`];
    case 'kategori': return [trygg(t.kategori.navn), `Kategori ${t.kategori.nr} av ${t.kategori.antall}`, bilde(meg.figur)];
    case 'les': return ['Les på TV-en', s.slider ? 'Finn tallet. Svarene åpner straks' : 'Knappene åpner straks', s.slider ? skyver() : valgknapper(true)];
    case 'svar': {
      const valg = meg.valg ?? (sendt?.runde === t.runde ? sendt.valg : null);
      if (valg === null && s.slider) return ['Dra i slideren', 'Nærmest og raskest gir mest', skyver()];
      if (valg === null) return ['Hva svarer {dere|du}?', t.modus ? 'Feil svar koster et liv' : 'Raskt svar gir flere poeng', valgknapper(false)];
      const forst = r?.type === 'forst' && r.lag === meg.nr;
      return [forst ? trygg(r.mobil) : 'Levert!', s.slider ? `{Dere|Du} gjettet ${trygg(tallTekst(valg, s.slider.enhet))}` : `{Dere|Du} svarte ${BOKSTAV[valg]}: ${trygg(s.alternativer[valg])}`, bilde(meg.figur)];
    }
    case 'fasit': {
      // Streak: bonus fra det tredje riktige på rad, og mer for hvert nye til laget bommer.
      const rr = t.rekkeregel;
      const rekke = meg.bonus ? `. <br>${meg.rekke} på rad: +${meg.bonus} i bonus` : meg.riktig && meg.rekke === rr.fra - 1 ? `. <br>${meg.rekke} på rad! Neste riktige gir bonus` : '';
      const brutt = meg.brutt ? `. <br>Rekka på ${meg.brutt} er brutt` : '';
      const paaFyr = meg.riktig && meg.rekke >= rr.fra;
      if (s.slider) {
        const { enhet } = s.slider;
        const unna = meg.valg === null ? '' : avstand(meg.valg, s.fasit) ? `. <br>{Dere|Du} var ${trygg(tallTekst(avstand(meg.valg, s.fasit), enhet))} unna` : '. <br>{Dere|Du} traff nøyaktig';
        return [trygg(meg.mobil ?? 'Velkommen'), `${meg.riktig ? `+${meg.fikk} poeng${rekke}. ` : ''}Riktig: ${trygg(tallTekst(s.fasit, enhet))}${unna}${brutt}`, paaFyr ? flammebilde() : meg.brutt ? flammebilde(true) : bilde(meg.valg === null ? 'krekel' : meg.riktig ? 'gris' : tema.reaksjon.feil.at(-1))];
      }
      if (meg.riktig) return [trygg(meg.mobil), `+${meg.fikk} poeng${rekke}`, paaFyr ? flammebilde() : bilde('gris')];
      return [trygg(meg.mobil ?? 'Velkommen'), `Riktig svar: ${trygg(s.alternativer[s.fasit])}${brutt}`, meg.brutt ? flammebilde(true) : bilde(meg.valg === null ? 'krekel' : tema.reaksjon.feil.at(-1))];
    }
    case 'tavle':
    case 'slutt':
      if (meg.sist) return [trygg(t.sistTekst), `{Dere|Du} er på ${meg.plass}. plass`, bilde(tema.reaksjon.sist)];
      if (meg.plass === 1 && fase === 'slutt') return [tema.vinner[ord('{1|0}')], '{Dere|Du} vant!', bilde('gris')];
      return [`{Dere|Du} er på ${meg.plass}. plass`, fase === 'slutt' ? 'Takk for i kveld' : 'Det er ikke over ennå', bilde(meg.figur)];
    default: return ['', '', ''];
  }
}

// Knappene merkes uten å lages på nytt, så listen ikke hopper mens noen blar i den.
function merkLyder(nyFlate) {
  const tatt = new Set(t.tavle.map((s) => s.lydnr));
  for (const k of document.querySelectorAll('[data-lyd]')) {
    const nr = Number(k.dataset.lyd);
    const min = nr === t.meg.lydnr;
    k.setAttribute('aria-pressed', min);
    k.disabled = !min && tatt.has(nr);
    if (min && nyFlate) k.scrollIntoView({ block: 'center' });
  }
}

function tegn() {
  if (sendt && (!['svar', 'prov'].includes(t.fase) || sendt.runde !== t.runde)) sendt = null;
  sett($('meg'), `${FIGUR[t.meg.figur]}<span>${trygg(t.meg.navn)}</span>`);
  if (t.modus?.form === 'overlev') sett($('poeng'), t.meg.liv ? hjerter(t.meg.liv, t.modus.liv) : 'Spøkelse');
  sett($('rekke'), !t.jeopardy && t.meg.rekke >= t.rekkeregel.fra ? flamme(t.meg.rekke, t.rekkeregel.fra) : '');
  const [tekst, under, flate] = innhold();
  // I Bløffen vises poengene først når TV-en har avslørt sannheten.
  if (t.modus?.form !== 'overlev') sett($('poeng'), `${poeng(t.meg.poeng - (modus.venterPaaTv() ? t.meg.fikk : 0))} p`);
  const b = $('beskjed');
  if (sett(b, `<span>${tekst}${under ? `<small>${under}</small>` : ''}</span>`)) {
    b.classList.remove('ny');
    void b.offsetWidth;
    b.classList.add('ny');
  }
  const nyFlate = sett($('flate'), flate);
  if (t.fase === 'lobby') { merkLyder(nyFlate); holdPlass('#snu, #poeng'); }
  if (nyFlate) { snu(); $('skrevet')?.focus(); }
  modus.etterTegning();
  visGjett();

  const r = t.reaksjon;
  if (r && r.nr !== visteReaksjon) {
    visteReaksjon = r.nr;
    const ute = t.jeopardy && !t.meg.brukt; // i Jeopardy er det bare de som buzzet, som får en reaksjon
    const monster = r.type === 'forst' ? (r.lag === t.meg.nr ? 60 : 0) : ute ? 0 : t.meg.riktig ? [60, 40, 60, 40, 200] : 400;
    if (monster && !ROLIG.matches) navigator.vibrate?.(monster);
  }
}

$('flate').addEventListener('click', (e) => {
  const lydknapp = e.target.closest('[data-lyd]');
  if (lydknapp) {
    lyd.settLyd(true); // må skje i selve trykket, ellers får ikke mobilen lage lyd
    lyd.stans();
    Promise.all([send('velg-lyd', { id, nr: Number(lydknapp.dataset.lyd) }), lyd.vekk()])
      .then(([{ laglyd }]) => lyd.spill('lag', laglyd))
      .catch(() => {}); // noen andre tok den først: knappen blir grå av seg selv
    return;
  }
  const hopp = e.target.closest('[data-hopp]');
  if (hopp) { if (!e.detail) hoppMed(hopp); return; } // fingeren er alt tatt hånd om, dette er for tastatur og skjermleser
  if (e.target.closest('[data-lever]')) return lever(gjett.v);
  if (modus.vedTrykk(e)) return;
  const rute = e.target.closest('[data-rute]');
  if (rute) {
    const [kategori, rad] = rute.dataset.rute.split('-').map(Number);
    valgteRute = true;
    return void send('velg-rute', { id, kategori, rad, runde: t.runde }, {}, 3).catch(() => {});
  }
  if (e.target.closest('#buzzer')) return buzz(); // for tastatur og skjermleser
  const knapp = e.target.closest('[data-svar]');
  if (knapp && !svarLaast() && !(e.detail && gammeltTrykk)) lever(Number(knapp.dataset.svar));
});

function lever(valg) {
  if (t.jeopardy ? t.fase !== 'prov' || !t.meg.svarer || sendt : t.fase !== 'svar' || sendt || t.meg.valg !== null) return;
  leverSvar({ runde: t.runde, valg }, { valg });
}

// Serveren tar bare imot svar på spørsmålet den er på nå, og bare det første fra hvert lag.
async function leverSvar(forsok, svar) {
  sendt = forsok;
  tegn();
  let feil = '';
  try {
    const { tatt } = await send('svar', { id, runde: forsok.runde, ...svar }, {}, 3);
    if (tatt) return;
    // Enten kom det første forsøket fram likevel, eller så er spillet et annet sted. Riktig bilde er på vei.
    await new Promise((r) => setTimeout(r, 1200));
  } catch { feil = 'Svaret kom ikke fram. Prøv igjen!'; }
  if (sendt !== forsok) return;
  sendt = null; // knappene må tilbake
  tegn();
  if (feil) document.querySelector('#beskjed small')?.replaceChildren(feil);
}

// ---------- liggende skjerm ----------
// Ligger mobilen, får svarene to kolonner som på storskjermen. «Snu» gjør det samme for dem som har låst rotasjonen.
const liggende = matchMedia('(orientation: landscape)');
let vilSnu = false;
try { vilSnu = localStorage.getItem('quiz-snu') === '1'; } catch { /* privat modus */ }
function snu() {
  // Tastaturet følger telefonen, så skjermen ligger ikke på siden mens laget skriver.
  const snudd = vilSnu && !liggende.matches && !document.getElementById('skriv');
  document.body.classList.toggle('snudd', snudd);
  document.body.classList.toggle('bred', snudd || liggende.matches);
  $('snu').hidden = liggende.matches;
  $('snu').setAttribute('aria-pressed', vilSnu);
}
$('snu').addEventListener('click', () => {
  vilSnu = !vilSnu;
  try { localStorage.setItem('quiz-snu', vilSnu ? '1' : ''); } catch { /* samme */ }
  snu();
});
liggende.addEventListener('change', snu);
addEventListener('resize', snu);
snu();
$('flate').addEventListener('contextmenu', (e) => e.preventDefault());

if (id) koble();
else visInngang();
