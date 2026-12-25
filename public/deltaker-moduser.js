// Mobilen i Siste lag står, Bløffen, Hvem i rommet og Tegn og gjett.
import { FIGUR } from '/figurer.js';
import { FARGENAVN, FARGER, Lerret, TYKKELSER } from '/lerret.js';
import { SPOK, avsloring } from '/moduser.js';
import { ROLIG, send, trygg } from '/strom.js';
import { figur } from '/tema.js';

const $ = (id) => document.getElementById(id);
const bilde = (f) => `<div class="stor">${figur(f) ?? f}</div>`;

// Det siste mobilen har fått fra serveren, og laget sin id. Settes av deltaker.js.
let t = null;
let id = null;
let tegnPaaNytt = () => {};
export function oppdater(ny, minId, igjen) {
  t = ny; id = minId; tegnPaaNytt = igjen;
  if (t.fase === 'lobby') auto = vistRunde = 0; // rundene telles forfra i neste spill
}

// ---------- felt der lagene skriver ----------
const felt = (hva, { ledetekst, knapp, sporsmal = '', maks = 40 }) => `<form id="skriv" data-hva="${hva}" data-runde="${t.runde}" autocomplete="off">
  ${sporsmal ? `<p class="gjelder">${trygg(sporsmal)}</p>` : ''}<label for="skrevet">${ledetekst}</label>
  <input id="skrevet" maxlength="${maks}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" required>
  <p id="skrivsvar" role="status"></p><button class="knapp">${knapp}</button></form>`;
const feltsvar = (tekst, klasse = '') => { const el = $('skrivsvar'); if (el) { el.textContent = tekst; el.className = klasse; } };

let sender = false;
async function sendFelt(hva, auto = false) {
  const el = $('skrevet');
  const tekst = el?.value.trim();
  if (!tekst || sender) return;
  sender = true;
  try {
    if (hva === 'logn') await send('svar', { id, tekst, runde: t.runde }, {}, 3);
    else {
      const { dom } = await send('gjett', { id, nr: t.nr, runde: t.runde, tekst });
      if (dom === 'feil') feltsvar(`«${tekst}» er feil`, 'bom');
      if (dom === 'nesten') feltsvar(`«${tekst}» er veldig nær!`, 'naer');
      if (dom && dom !== 'riktig') { el.value = ''; el.focus(); }
    }
  } catch (f) {
    if (!auto) feltsvar(f instanceof TypeError ? 'Får ikke kontakt. Prøv igjen.' : f.message, 'bom');
  } finally { sender = false; }
}
// Gir tilbake true når skjemaet hører til her.
export function vedSkjema(form) {
  if (!form.dataset.hva) return false;
  sendFelt(form.dataset.hva);
  return true;
}
// Går tida ut, leveres løgnen slik den står.
let auto = 0;
setInterval(() => {
  if (t?.modus?.form !== 'bloff' || t.fase !== 'skriv' || t.modus.logn || auto === t.runde || t.frist - performance.now() > 700) return;
  auto = t.runde;
  sendFelt('logn', true);
}, 150);

// ---------- Siste lag står ----------
let valgt = null; // knappen som nettopp ble trykket, til serveren har svart
const lagknapper = (hva, laast = () => false) => `<div class="lagvalg">${t.tavle.toSorted((a, b) => a.nr - b.nr).map((s) => `<button data-${hva}="${s.nr}" ${laast(s) ? 'disabled' : ''}>${FIGUR[s.figur]}<span>${trygg(s.navn)}</span></button>`).join('')}</div>`;

function sisteLag(vanlig) {
  const { meg, modus: m, fase } = t;
  if (fase === 'slutt') return meg.plass === 1 ? ['Siste {lag|spiller} står!', '{Dere|Du} vant!', bilde('gris')] : [`{Dere|Du} kom på ${meg.plass}. plass`, meg.ut ? `{Dere|Du} røk ut på spørsmål ${meg.ut}` : '{Dere|Du} holdt helt inn', bilde(meg.liv ? meg.figur : SPOK)];
  const mistet = m.tapte.some((x) => x.nr === meg.nr);
  if (meg.liv === 0) {
    if (fase === 'fasit') return mistet ? ['{Dere|Du} røk ut!', 'Nå er {dere spøkelser|du et spøkelse}, og kan plage de andre', bilde(SPOK)] : ['Buuu!', '{Hold dere klare|Hold deg klar}. Snart kan {dere|du} plage noen igjen', bilde(SPOK)];
    if (meg.harPlaget) return ['Buuu!', `{Dere|Du} spøker hos ${trygg(meg.harPlaget)}`, bilde(SPOK)];
    return ['Hvem skal plages?', '{Ett lag|Én} per spørsmål', lagknapper('plag', (s) => !s.liv || s.svart || m.spok.some((x) => x.paaNr === s.nr))];
  }
  const [beskjed, under, flate] = vanlig();
  if (meg.spok && fase !== 'fasit') return [beskjed, `${trygg(meg.spok.fra)} spøker på mobilen {deres|din}!`, flate];
  if (fase !== 'fasit') return [beskjed, under, flate];
  return [beskjed, `${under}. <br>${mistet ? `{Dere|Du} mistet et liv og har ${meg.liv} igjen` : m.reddet && !meg.riktig ? 'Alle bommet, så ingen mister liv' : '{Dere|Du} lever fortsatt'}`, flate];
}

// Spøkelset legger seg over svarene i noen sekunder, fra knappene åpner.
let spokTimer;
export function visSpok() {
  const flate = $('flate');
  const spok = t?.modus && t.fase !== 'fasit' ? t.meg?.spok : null;
  const igjen = !spok ? 0 : t.fase === 'svar' ? t.mottatt + spok.igjenMs - performance.now() : Infinity;
  for (const e of ['taake', 'oppned', 'skjelv', 'mygg']) flate.classList.toggle(`spok-${e}`, igjen > 0 && spok.effekt === e);
  clearTimeout(spokTimer);
  if (igjen > 0 && igjen < Infinity) spokTimer = setTimeout(visSpok, igjen + 30);
}

// ---------- Bløffen ----------
let vistRunde = 0; // runden (t.runde) der sannheten er vist på TV-en
let avslorTimer;
const naarSant = () => avsloring(t.modus.svarene).sant * 1000 + 400;
// Poengene og resultatet venter til TV-en har vist det.
export const venterPaaTv = () => t.modus?.form === 'bloff' && t.fase === 'fasit' && vistRunde !== t.runde;

function bloff() {
  const { modus: m, fase, meg, runde } = t;
  if (fase === 'skriv') {
    if (m.logn) return ['Løgnen er levert', `«${trygg(m.logn)}»`, bilde(meg.figur)];
    return ['Skriv en løgn!', 'Få de andre til å tro på den', felt('logn', { ledetekst: 'Et falskt svar', knapp: 'Lever løgnen', sporsmal: m.tekst })];
  }
  if (fase === 'velg') {
    if (m.valgt) return ['Valgt!', `{Dere|Du} tror på «${trygg(m.valgt)}»`, bilde(meg.figur)];
    return ['Hva er sant?', 'Resten er løgn', `<div class="valgliste">${m.svarene.map((x, i) => `<button data-valg="${i}" ${i === m.egen ? 'disabled' : ''}>${trygg(x.tekst)}${i === m.egen ? '<small>{Deres|Din} løgn</small>' : ''}</button>`).join('')}</div>`];
  }
  if (venterPaaTv()) {
    clearTimeout(avslorTimer);
    avslorTimer = setTimeout(() => { vistRunde = runde; tegnPaaNytt(); }, Math.max(0, t.mottatt + naarSant() - performance.now()));
    return ['Se på TV-en', 'Nå avsløres løgnene', bilde(meg.figur)];
  }
  const lurte = m.lurte ? `{Dere|Du} lurte ${m.lurte}{ lag|}` : 'Ingen gikk på løgnen {deres|din}';
  if (m.fant) return ['{Dere|Du} fant sannheten!', `${m.logn ? `${lurte}. <br>` : ''}+${meg.fikk} poeng`, bilde('gris')];
  return [m.valgt ? '{Dere|Du} ble lurt!' : '{Dere|Du} valgte ingenting', `Riktig svar: ${trygg(m.riktig)}. <br>${m.lurte ? `${lurte}: +${meg.fikk} poeng` : lurte}`, bilde(m.lurte ? 'rev' : 'krekel')];
}

// ---------- Hvem i rommet ----------
function hvem() {
  const { modus: m, fase, meg } = t;
  if (fase === 'stem') {
    if (m.valgt) return ['Stemt!', `{Dere|Du} stemte på ${trygg(m.valgt.navn)}`, bilde(m.valgt.figur)];
    return [trygg(m.tekst), 'Stem som flertallet, så får {dere|du} poeng', lagknapper('stem')];
  }
  const stemmer = m.resultat.find((x) => x.nr === meg.nr);
  const paaDere = stemmer?.stemmer.length ? `. <br>${stemmer.stemmer.length} stemte på {dere|deg}` : '';
  if (meg.fikk) return ['Enig med flertallet!', `+${meg.fikk} poeng${paaDere}`, bilde(stemmer?.topp ? meg.figur : 'gris')];
  return [m.valgt ? 'Der sto {dere|du} alene' : '{Dere|Du} stemte ikke', `Ingen poeng${paaDere}`, bilde(stemmer?.topp ? meg.figur : 'krekel')];
}

// ---------- Tegn og gjett ----------
const lerret = new Lerret();
let farge = 0;
let tykkelse = 1;
let ko = []; // biter som ikke er sendt ennå
let paaVei = false;
let forrige = null; // siste punkt mens fingeren er nede

const brett = () => `<div class="tegnebrett" data-runde="${t.runde}"><div class="arket"><canvas id="lerret" aria-label="Tegn her"></canvas></div>
  <div class="redskap"><div class="farger">${FARGER.map((f, i) => `<button data-farge="${i}" style="--farge:${f}" aria-label="${FARGENAVN[i]}">${i === FARGER.length - 1 ? 'Visk' : ''}</button>`).join('')}</div>
  <div class="tykkelser">${TYKKELSER.map((w, i) => `<button data-tykkelse="${i}" aria-label="${['Tynn', 'Middels', 'Tykk'][i]} strek"><i style="--t:${0.35 + i * 0.4}rem"></i></button>`).join('')}<button data-angre>Angre</button><button data-tom>Tøm</button></div></div></div>`;

function tegn() {
  const { modus: m, fase, meg } = t;
  const navn = trygg(m.tegner?.navn ?? '');
  if (fase === 'ord') {
    if (meg.tegner) return ['{Dere|Du} skal tegne!', 'Velg et ord. Ikke si det høyt', `<div class="valgliste">${m.forslag.map((o, i) => `<button data-ord="${i}">${trygg(o)}<small>${['Lett', 'Middels', 'Vanskelig'][i]}</small></button>`).join('')}</div>`];
    return [`${navn} skal tegne`, 'Se på TV-en, og gjett her', bilde(m.tegner?.figur ?? meg.figur)];
  }
  if (fase === 'tegn') {
    if (meg.tegner) return [`Tegn: ${trygg(m.ord)}`, '', brett()];
    if (meg.riktig) return ['Riktig!', 'Ikke røp det for de andre', bilde('gris')];
    return ['Hva tegnes?', 'Se på TV-en. Gjett så mye {dere|du} vil', felt('gjett', { ledetekst: 'Gjett ordet', knapp: 'Gjett' })];
  }
  const ord = `Ordet var ${trygg(m.ord ?? '')}`;
  if (meg.tegner) return [m.antallRiktige ? 'Fin tegning!' : 'Var det en potet?', `${m.antallRiktige} klarte den. <br>+${meg.fikk} poeng`, bilde(m.antallRiktige ? 'gris' : 'krekel')];
  return meg.riktig ? ['{Dere|Du} klarte det!', `${ord}. <br>+${meg.fikk} poeng`, bilde('gris')] : ['Ikke denne gangen', ord, bilde('krekel')];
}

// Kalles når flaten er på plass.
export function etterTegning() {
  visSpok();
  if (t.modus?.form !== 'tegn') return;
  if (lerret.nr !== t.runde || t.fase === 'ord') { lerret.tom(t.runde); ko = []; }
  const el = $('lerret');
  if (!el) return;
  lerret.fest(el);
  merkRedskap();
}
addEventListener('resize', () => { if (t?.modus && $('lerret')) { lerret.el = null; lerret.fest($('lerret')); } });

function merkRedskap() {
  for (const b of document.querySelectorAll('.redskap [data-farge]')) b.setAttribute('aria-pressed', Number(b.dataset.farge) === farge);
  for (const b of document.querySelectorAll('.redskap [data-tykkelse]')) b.setAttribute('aria-pressed', Number(b.dataset.tykkelse) === tykkelse);
}

// Kobler mobilen seg til igjen midt i tegningen, får den tegningen tilbake.
export function vedStrek(d) {
  lerret.motta(d);
  if (d.alt) lerret.utfor(ko.map((o) => [...o]));
}

function legg(op) {
  lerret.utfor([[...op]]);
  const siste = ko.at(-1);
  if (op[0] === 'mer' && ['ny', 'mer'].includes(siste?.[0]) && siste.length < 200) siste.push(...op.slice(1));
  else ko.push(op);
}
// Bitene sendes én bunke om gangen, så de alltid kommer fram i riktig rekkefølge.
setInterval(async () => {
  if (paaVei || !ko.length || t?.fase !== 'tegn' || !t.meg?.tegner) return;
  const bunke = [];
  for (let tegn = 0; ko.length && bunke.length < 50 && tegn + ko[0].length * 5 < 3600;) { tegn += ko[0].length * 5; bunke.push(ko.shift()); }
  const { nr, runde } = t;
  paaVei = true;
  try { await send('strek', { id, nr, runde, ops: bunke }); } catch (f) {
    if (f instanceof TypeError && t.runde === runde) ko.unshift(...bunke); // nettet falt ut, prøv igjen
    else if (t.runde === runde) document.querySelector('#beskjed small, #beskjed span')?.replaceChildren(f.message);
  } finally { paaVei = false; }
}, 150);

const punkt = (e) => {
  const r = $('lerret').getBoundingClientRect();
  const [x, y] = document.body.classList.contains('snudd') ? [(e.clientY - r.top) / r.height, (r.right - e.clientX) / r.width] : [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  return [x, y].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 1000));
};
$('flate').addEventListener('pointerdown', (e) => {
  if (e.target.id !== 'lerret' || t.fase !== 'tegn' || forrige) return;
  e.preventDefault();
  e.target.setPointerCapture(e.pointerId);
  const p = punkt(e);
  forrige = { id: e.pointerId, p };
  legg(['ny', farge, tykkelse, ...p]);
});
$('flate').addEventListener('pointermove', (e) => {
  if (e.pointerId !== forrige?.id || !$('lerret')) return;
  for (const x of e.getCoalescedEvents?.() ?? [e]) {
    const p = punkt(x);
    if (Math.hypot(p[0] - forrige.p[0], p[1] - forrige.p[1]) < 5) continue;
    forrige.p = p;
    legg(['mer', ...p]);
  }
});
for (const slipp of ['pointerup', 'pointercancel', 'lostpointercapture']) $('flate').addEventListener(slipp, (e) => { if (e.pointerId === forrige?.id) forrige = null; });

// Gir tilbake true når trykket hører til her.
export function vedTrykk(e) {
  const b = e.target.closest('button');
  if (!b || !t?.modus) return false;
  const d = b.dataset;
  const ett = (sti, data) => {
    if (valgt) return true;
    valgt = b;
    b.classList.add('trykket');
    if (!ROLIG.matches) navigator.vibrate?.(30);
    send(sti, { ...data, runde: t.runde }, {}, 3).catch((f) => {
      const under = document.querySelector('#beskjed small');
      if (under && !(f instanceof TypeError)) under.textContent = f.message;
    }).finally(() => { b.classList.remove('trykket'); valgt = null; });
    return true;
  };
  if (d.valg !== undefined) return ett('svar', { id, valg: Number(d.valg) });
  if (d.stem) return ett('svar', { id, valg: Number(d.stem) });
  if (d.plag) return ett('spok', { id, nr: Number(d.plag) });
  if (d.ord !== undefined) return ett('velg-ord', { id, nr: Number(d.ord) });
  if (d.farge) { farge = Number(d.farge); merkRedskap(); return true; }
  if (d.tykkelse) { tykkelse = Number(d.tykkelse); merkRedskap(); return true; }
  if (d.angre !== undefined) { if (lerret.strek.length) legg(['angre']); return true; }
  if (d.tom !== undefined) { if (lerret.strek.length) legg(['tom']); return true; }
  return false;
}

// Returnerer [beskjed, underbeskjed, flate]. vanlig() er det mobilen viser i en vanlig quiz.
export function modusInnhold(vanlig) {
  const { form } = t.modus;
  if (form === 'overlev') return sisteLag(vanlig);
  if (t.fase === 'slutt') return vanlig();
  return { bloff, hvem, tegn }[form]();
}
