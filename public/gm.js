import { FIGUR } from '/figurer.js';
import { brukTema, tema } from '/tema.js';
import { egneSporsmal } from '/egne.js';
import { TEMAER, passer, vanligeAv } from '/temaer.js';
import { tallTekst } from '/poengregel.js';
import { lytt, send, sett, verdtNaa, trygg, poeng, BOKSTAV } from '/strom.js';

const $ = (id) => document.getElementById(id);
// Koden huskes bare i denne fanen, og fjernes fra adressefeltet så den ikke vises til andre.
const skrevet = new URLSearchParams(location.search).get('kode')?.trim();
const kode = skrevet ?? sessionStorage.getItem('vertskode') ?? '';
const kodehode = kode ? { 'x-vertskode': encodeURIComponent(kode) } : {};
if (skrevet !== undefined) history.replaceState(null, '', location.pathname);
const melding = (t) => { $('melding').textContent = t; };
const gm = (hva, data) => send(`vert/${hva}`, data, kodehode)
  .then(() => melding(''))
  .catch((e) => melding(e instanceof TypeError ? 'Får ikke kontakt med quizen.' : e.message));

let t = null;
let info;

function statuslinje() {
  const s = t.sporsmal;
  const rette = t.tavle.filter((x) => t.svarNaa?.[x.nr]?.riktig).length;
  return {
    lobby: t.tavle.length ? `${t.tavle.length} lag er klare` : 'Venter på lagene',
    kategori: 'Viser kategoriplakaten',
    les: 'Alle leser, svarknappene er låst',
    svar: `${s?.antallSvart} av ${t.tavle.length} lag har svart`,
    fasit: `${rette} av ${t.tavle.length} ${s?.slider ? 'var nær nok til å få poeng' : 'svarte riktig'}`,
    tavle: 'Poengtavla vises på storskjermen',
    slutt: 'Quizen er ferdig',
  }[t.fase];
}

function naa() {
  const status = `<div class="status"><span>${statuslinje()}</span><b class="tid"></b></div>`;
  if (t.fase === 'lobby') {
    const a = t.bli;
    const kort = (u) => trygg(u.replace(/^https?:\/\//, ''));
    const valg = info.adresser.map((u, i) => `<option value="${i}" ${u === a?.url ? 'selected' : ''}>${kort(u)}</option>`).join('');
    return `${status}      <div class="lenker"><div class="qr">${a?.qr ?? ''}</div><dl>
        <div><dt>1. Storskjermen</dt><dd><small>Åpne den, dra vinduet over på TV-en og klikk i det.${a ? ` Egen nettleser på TV-en: <strong>${kort(a.url)}/tv</strong>` : ''}</small></dd></div>
        <div><dt>2. Lagene</dt><dd>${a ? `<strong>${kort(a.url)}</strong>` : 'Fant ikke noe nettverk. Koble til wifi og start quizen på nytt.'}<small>Ett lag per mobil. De skanner koden på TV-en.${a?.hostet ? '' : ' Mobilene må være på samme nett som denne maskinen.'}</small></dd></div>
        ${info.adresser.length > 1 ? `<div><dt><label for="adr">Virker ikke koden? Prøv en annen adresse</label></dt><dd><select id="adr">${valg}</select></dd></div>` : ''}
        <div><dt>3. Velg antall nede til høyre og start</dt><dd><small>Kategoriene trekkes blant ${delt()[0].length} vanlige og ${delt()[1].length} med ${sesong()}. Du velger hvor mange som skal være vanlig quiz.</small></dd></div>
      </dl></div>`;
  }
  const runde = `<p class="hvor">Kategoriene i runden: ${t.kategorier.map(trygg).join(', ')}</p>`;
  if (t.kategori) return `${status}<p class="hvor">Kategori ${t.kategori.nr} av ${t.kategori.antall}</p><p class="tekst">${trygg(t.kategori.navn)}</p>${runde}`;
  if (!t.sporsmal) return `${status}<p class="hvor">Etter spørsmål ${t.nr} av ${t.antall}</p>${runde}`;
  const s = t.sporsmal;
  const svar = s.alternativer.map((a, i) => `<li class="${i === s.fasit ? 'rett' : ''}"><b>${BOKSTAV[i]}</b>${trygg(a)}</li>`).join('');
  const fasit = s.slider
    ? `<ul class="svarliste"><li class="rett">${trygg(tallTekst(s.fasit, s.slider.enhet))}</li><li>Skala: ${tallTekst(s.slider.min)} til ${trygg(tallTekst(s.slider.maks, s.slider.enhet))}</li></ul>`
    : `<ul class="svarliste">${svar}</ul>`;
  return `${status}<p class="hvor">Spørsmål ${t.nr} av ${t.antall} · ${trygg(s.tema)}${t.fase === 'fasit' ? '' : ' · verdt <strong class="verdt"></strong> poeng nå'}</p>
    <p class="tekst">${trygg(s.tekst)}</p>${fasit}
    <p class="fakta"><strong>Til opplesning etterpå</strong>${trygg(s.fakta)}</p>`;
}

const aapne = new Set(); // lag der gamemasteren har brettet ut alle svarene

const svartekst = (h) => (h.valg === null ? 'Svarte ikke' : h.slider ? trygg(h.svar) : `${BOKSTAV[h.valg]}: ${trygg(h.svar)}`);
const fortegn = (n) => (n > 0 ? `+${n}` : poeng(n));
const sek = (n) => `${String(n.toFixed(1)).replace('.', ',')} s`;

function lagrad(s) {
  const n = trygg(s.navn);
  const alle = t.historikk[s.nr] ?? [];
  const her = t.svarNaa?.[s.nr] ?? alle.find((h) => h.nr === t.nr);
  let naa = '';
  if (t.fase !== 'lobby' && t.nr && t.fase !== 'kategori') {
    if (her && her.valg !== null) naa = `<div class="svar ${her.riktig ? 'ja' : 'nei'}"><b>${her.slider ? (her.riktig ? '✓ Nær nok' : '✗ For langt unna') : her.riktig ? '✓ Riktig' : '✗ Feil'}</b> ${svartekst(her)} <small>${sek(her.sek)}, ${fortegn(her.poeng)} p</small></div>`;
    else naa = `<div class="svar tom">${!s.paa ? 'Frakoblet' : t.fase === 'les' || t.fase === 'svar' ? 'Har ikke svart ennå' : 'Svarte ikke'}</div>`;
  } else if (!s.paa) naa = '<div class="svar tom">Frakoblet</div>';
  const rette = alle.filter((h) => h.riktig).length;
  const tidligere = alle.length ? `<details data-lag="${s.nr}" ${aapne.has(s.nr) ? 'open' : ''}><summary>Alle svar: ${rette} ${rette === 1 ? 'riktig' : 'riktige'}, ${alle.length - rette} feil</summary><ol>${alle.toReversed().map((h) => `<li class="${h.riktig ? 'ja' : 'nei'}"><span>Spm. ${h.nr}</span><span>${h.riktig ? '✓' : '✗'} ${svartekst(h)}</span><span>${fortegn(h.poeng)}</span></li>`).join('')}</ol></details>` : '';
  return `<li class="${s.paa ? '' : 'borte'}">
    <div class="linje">${FIGUR[s.figur]}<span class="navn">${n}<small>♪ Lyd ${s.lydnr + 1}</small></span>
      ${t.fase === 'lobby' ? '' : `<button data-poeng="-50" data-nr="${s.nr}" aria-label="Trekk 50 poeng fra ${n}">−50</button><em>${poeng(s.poeng)}</em><button data-poeng="50" data-nr="${s.nr}" aria-label="Gi ${n} 50 poeng">+50</button>`}
      <button class="ut" data-fjern="${s.nr}" aria-label="Kast ut ${n}" title="Kast ut">×</button></div>
    ${naa}${tidligere}</li>`;
}

function folk() {
  const hva = t.fase === 'lobby' || !t.nr ? '' : `<p class="hjelp">Svar på spørsmål ${t.nr} og poeng totalt:</p>`;
  return `<h2>Lag (${t.tavle.length})</h2>${hva}${t.tavle.length ? `<ul class="spillere">${t.tavle.map(lagrad).join('')}</ul>` : '<p>Ingen ennå. Pinlig stille her.</p>'}
    <p class="hjelp"><kbd>Mellomrom</kbd> går videre. <kbd>M</kbd> slår lyden på TV-en av og på.</p>`;
}

// ---------- navn og design ----------
// Nettleseren husker valget, for serveren glemmer det når den starter på nytt.
const HUSK = 'quiz-utseende';
$('temaer').innerHTML = Object.entries(TEMAER).map(([id, x]) => `<button type="button" data-tema="${id}">${FIGUR[x.figurer[0]]}<span>${x.navn}</span></button>`).join('');
function velgUtseende(valg) {
  gm('utseende', valg);
  try { localStorage.setItem(HUSK, JSON.stringify({ tema: t.quiz.tema, navn: t.quiz.eget, ...valg })); } catch { /* privat modus */ }
}
function hentUtseende() {
  if (t.quiz.valgt) return;
  try { const valg = JSON.parse(localStorage.getItem(HUSK)); if (valg) gm('utseende', valg); } catch { /* ingenting å hente */ }
}
$('temaer').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) velgUtseende({ tema: b.dataset.tema }); });
$('quiznavn').addEventListener('change', (e) => velgUtseende({ navn: e.target.value }));
$('quiznavn').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
function tegnUtseende() {
  if (brukTema(t.quiz, 'Gamemaster – ')) fyllValg();
  $('utseende').hidden = t.fase !== 'lobby';
  for (const b of $('temaer').children) b.setAttribute('aria-pressed', b.dataset.tema === t.quiz.tema);
  $('quiznavn').placeholder = tema.quiz;
  if (document.activeElement !== $('quiznavn')) $('quiznavn').value = t.quiz.eget;
}

// ---------- antall kategorier og spørsmål ----------
const aktuelle = () => info.kategorier.filter((k) => passer(k, t?.quiz.tema ?? 'gutta'));
const delt = () => [aktuelle().filter((k) => k.vanlig), aktuelle().filter((k) => !k.vanlig)];
const sesong = () => (TEMAER[t?.quiz.tema ?? 'gutta'].sesong === 'paske' ? 'påske' : 'jul');
let andelVanlig = null; // null til gamemaster har valgt. Huskes som andel, så «alle» forblir alle når antallet endres.
const valgliste = (el, tall, vanlig) => {
  const naa = Number(el.value) || vanlig;
  const valgt = tall.includes(naa) ? naa : tall.at(-1);
  el.innerHTML = tall.map((n) => `<option ${n === valgt ? 'selected' : ''}>${n}</option>`).join('');
};
function fyllValg() {
  valgliste($('kategorier'), [2, 3, 4, 5, 6, 8, 10].filter((n) => n <= aktuelle().length), 4);
  const n = Number($('kategorier').value);
  const [vanlige, andre] = delt();
  // Påske har bare to kategorier, så der må resten være vanlige.
  const fra = Math.max(0, n - andre.length);
  const til = Math.min(n, vanlige.length);
  const valgt = Math.min(til, Math.max(fra, andelVanlig === null ? vanligeAv(n) : Math.round(andelVanlig * n)));
  const navn = (v) => (v === 0 ? `Ingen, bare ${sesong()}` : v === n ? `Alle, ingen ${sesong()}` : `${v} av ${n}`);
  $('vanlige').innerHTML = Array.from({ length: til - fra + 1 }, (_, i) => fra + i).map((v) => `<option value="${v}" ${v === valgt ? 'selected' : ''}>${navn(v)}</option>`).join('');
  // Bare antall som det finnes nok spørsmål til, også om de minste kategoriene blir trukket.
  const minst = (liste, antall) => liste.map((k) => k.antall).sort((a, b) => a - b).slice(0, antall).reduce((a, b) => a + b, 0);
  valgliste($('antall'), [10, 20, 30, 40, 50].filter((x) => x <= minst(vanlige, valgt) + minst(andre, n - valgt)), 20);
}
$('kategorier').addEventListener('change', fyllValg);
$('vanlige').addEventListener('change', () => { andelVanlig = Number($('vanlige').value) / Number($('kategorier').value); fyllValg(); });

const KNAPP = { lobby: 'Start quizen', svar: 'Vis fasit nå', fasit: 'Neste spørsmål', tavle: 'Neste kategori', slutt: 'Ny runde' };

function tegn() {
  tegnUtseende();
  sett($('naa'), naa());
  const rullet = $('folk').scrollTop;
  if (sett($('folk'), folk()) && rullet) $('folk').scrollTo(0, rullet);
  $('videre').textContent = t.fase === 'fasit' && t.nr >= t.antall ? 'Se hvem som vant' : KNAPP[t.fase] ?? 'Vent litt …';
  $('videre').disabled = !KNAPP[t.fase] || (t.fase === 'lobby' && !t.tavle.length);
  $('valgene').hidden = t.fase !== 'lobby';
  $('avbryt').hidden = t.fase === 'lobby';
  $('lyd').textContent = `Lyd på TV: ${t.lyd ? 'på' : 'av'}`;
  $('lyd').setAttribute('aria-pressed', t.lyd);
  tikk();
}

function tikk() {
  const el = document.querySelector('#naa .tid');
  const v = document.querySelector('#naa .verdt');
  if (v && t?.sporsmal) v.textContent = verdtNaa(t);
  if (!el || !t) return;
  const sek = t.frist ? Math.max(0, Math.ceil((t.frist - performance.now()) / 1000)) : null;
  el.textContent = sek ?? '';
  el.parentElement.classList.toggle('haster', t.fase === 'svar' && sek <= 5);
}
setInterval(tikk, 200);

function gaaVidere() {
  if (!t || $('videre').disabled) return;
  if (t.fase === 'lobby') gm('start', { antall: Number($('antall').value), kategorier: Number($('kategorier').value), vanlige: Number($('vanlige').value) });
  else gm('videre', { fase: t.fase, nr: t.nr });
}
$('videre').addEventListener('click', gaaVidere);
$('lyd').addEventListener('click', () => gm('lyd', { paa: !t?.lyd }));
$('aapnetv').addEventListener('click', () => window.open('/tv', 'julequiz-for-gutta-tv', 'popup,width=1280,height=720'));
$('avbryt').addEventListener('click', () => { if (confirm('Avslutte quizen? Poengene forsvinner.')) gm('avbryt'); });
$('gm').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.poeng) gm('poeng', { nr: Number(b.dataset.nr), endring: Number(b.dataset.poeng) });
  if (b?.dataset.fjern) {
    const s = t.tavle.find((x) => x.nr === Number(b.dataset.fjern));
    if (s && (t.fase === 'lobby' || confirm(`Kaste ut ${s.navn}? Poengene forsvinner.`))) gm('fjern', { nr: s.nr });
  }
});
$('gm').addEventListener('toggle', (e) => {
  const nr = Number(e.target.dataset?.lag);
  if (nr) aapne[e.target.open ? 'add' : 'delete'](nr);
}, true);
$('gm').addEventListener('change', (e) => { if (e.target.id === 'adr') gm('adresse', { nr: Number(e.target.value) }); });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('button, select, input, summary, dialog')) return;
  if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); gaaVidere(); }
  if (e.key.toLowerCase() === 'm') $('lyd').click();
});
// Etter et museklikk skal mellomrom styre quizen, ikke knappen man sist traff.
addEventListener('click', (e) => { if (e.detail) document.activeElement?.closest('button, summary')?.blur(); });

info = await fetch('/api/info', { headers: kodehode }).then((r) => r.json());
if (!info.vert) {
  sessionStorage.removeItem('vertskode');
  $('kodefeil').textContent = info.kodefeil ?? (kode ? 'Feil kode. Prøv igjen.' : '');
  $('kode').hidden = false;
  $('kodefelt').focus();
} else {
  if (kode) sessionStorage.setItem('vertskode', kode);
  $('gm').hidden = $('bunn').hidden = false;
  fyllValg();
  egneSporsmal({ sett: (ny) => { info = ny; fyllValg(); tegn(); }, hode: kodehode, info });
  lytt(`/api/strom?rolle=gm&kode=${encodeURIComponent(kode)}`, {
    vedTilstand: (ny) => { const forste = !t; t = ny; tegn(); if (forste) hentUtseende(); },
    vedBrudd: (brutt) => melding(brutt ? 'Mistet kontakten med quizen. Prøver igjen …' : ''),
  });
}
