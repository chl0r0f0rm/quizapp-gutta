import { FIGUR, flamme } from '/figurer.js';
import { brukTema, tema } from '/tema.js';
import { egneSporsmal } from '/egne.js';
import { TEMAER, passer, vanligeAv } from '/temaer.js';
import { tallTekst } from '/poengregel.js';
import { delbar, lagfarge, lytt, send, sett, verdtNaa, trygg, poeng, BOKSTAV } from '/strom.js';
import { godtaKode, kode, kodehode, sporOmKode } from '/vertskode.js';

const $ = (id) => document.getElementById(id);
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
    brett: t.jeopardy?.ferdig ? (t.jeopardy.linje ? 'Tre på rad! Spillet er avgjort' : 'Brettet er fullt') : `${t.jeopardy?.velger?.navn ?? 'Ingen'} velger på mobilen`,
    buzz: 'Buzzeren er åpen',
    prov: t.jeopardy?.form === 'bondesjakk' && !s?.bommet.length ? `${s?.svarer?.navn} har tur og svarer` : `${s?.svarer?.navn} var først og svarer nå`,
    dom: `Godkjenner du svaret til ${s?.svarer?.navn}?`,
  }[t.fase];
}

function naa() {
  const status = `<div class="status"><span>${trygg(statuslinje())}</span><b class="tid"></b></div>`;
  if (t.fase === 'lobby') {
    const a = t.bli;
    const kort = (u) => trygg(u.replace(/^https?:\/\//, ''));
    const valg = info.adresser.map((u, i) => `<option value="${i}" ${u === a?.url ? 'selected' : ''}>${kort(u)}</option>`).join('');
    return `${status}      <div class="lenker"><div class="qr">${a?.qr ?? ''}</div><dl>
        <div><dt>1. Storskjermen</dt><dd><small>Åpne den, dra vinduet over på TV-en og klikk i det.${a ? ` Egen nettleser på TV-en: <strong>${kort(a.url)}/tv</strong>` : ''}</small></dd></div>
        <div><dt>2. Lagene</dt><dd>${a ? `<strong>${kort(a.url)}</strong>` : 'Fant ikke noe nettverk. Koble til wifi og start quizen på nytt.'}<small>Ett lag per mobil. De skanner koden på TV-en.${a?.hostet ? '' : ' Mobilene må være på samme nett som denne maskinen.'}</small></dd></div>
        ${info.adresser.length > 1 ? `<div><dt><label for="adr">Virker ikke koden? Prøv en annen adresse</label></dt><dd><select id="adr">${valg}</select></dd></div>` : ''}
        <div><dt>3. Velg antall nede til høyre og start</dt><dd><small>${form === 'bondesjakk' ? 'Ni ruter med hver sin kategori. Laget som har tur, velger rute og svarer først. Feil svar gir de andre sjansen til å stjele ruta med buzzeren. Tre på rad vinner, og blir brettet fullt, vinner laget med flest ruter. ' : form === 'jeopardy' ? `Det blir fem spørsmål i hver kategori, ${5 * Number($('kategorier').value)} til sammen. Riktig svar gir poengene på ruta, feil svar trekker like mange. ` : `Etter ${t.rekkeregel.fra} riktige på rad gir hvert nye riktige svar ${t.rekkeregel.bonus} ekstra poeng. `}Kategoriene trekkes blant ${delt()[0].length} vanlige og ${delt()[1].length} med ${sesong()}. Du velger hvor mange som skal være vanlig quiz.</small></dd></div>
      </dl></div>`;
  }
  if (t.fase === 'brett') return status + (t.jeopardy.form === 'bondesjakk' ? sjakkbrett() : brett());
  const runde = `<p class="hvor">Kategoriene i runden: ${t.kategorier.map(trygg).join(', ')}</p>`;
  if (t.kategori) return `${status}<p class="hvor">Kategori ${t.kategori.nr} av ${t.kategori.antall}</p><p class="tekst">${trygg(t.kategori.navn)}</p>${runde}`;
  if (!t.sporsmal) return `${status}<p class="hvor">Etter spørsmål ${t.nr}${t.antall ? ` av ${t.antall}` : ''}</p>${runde}`;
  const s = t.sporsmal;
  const svar = s.alternativer.map((a, i) => `<li class="${i === s.fasit ? 'rett' : s.feilValg?.includes(i) ? 'strok' : ''}"><b>${BOKSTAV[i]}</b>${trygg(a)}</li>`).join('');
  const fasit = s.slider
    ? `<ul class="svarliste"><li class="rett">${trygg(tallTekst(s.fasit, s.slider.enhet))}</li><li>Skala: ${tallTekst(s.slider.min)} til ${trygg(tallTekst(s.slider.maks, s.slider.enhet))}</li></ul>`
    : `<ul class="svarliste">${svar || `<li class="rett">${trygg(s.fasitTekst)}</li>`}</ul>`;
  const verdt = t.jeopardy?.form === 'bondesjakk' ? '' : s.verdi ? ` · ${s.verdi} poeng` : t.fase === 'fasit' ? '' : ' · verdt <strong class="verdt"></strong> poeng nå';
  return `${status}<p class="hvor">Spørsmål ${t.nr}${t.antall ? ` av ${t.antall}` : ''} · ${trygg(s.tema)}${verdt}</p>
    <p class="tekst">${trygg(s.tekst)}</p>${dom(s)}${fasit}
    <p class="fakta"><strong>Til opplesning etterpå</strong>${trygg(s.fakta)}</p>`;
}

// ---------- Jeopardy ----------
// Gamemaster kan velge for laget, gi turen videre eller stoppe før brettet er tomt.
function brett() {
  const { brett: kolonner } = t.jeopardy;
  const ruter = kolonner[0].ruter.map((_, r) => kolonner.map((k, i) => `<button data-rute="${i}-${r}" ${k.ruter[r] ? '' : 'disabled'} aria-label="${trygg(k.navn)} for ${(r + 1) * 100}">${k.ruter[r] ?? '–'}</button>`).join('')).join('');
  return `<p class="hvor">${t.nr} av ${t.antall} ruter er tatt. Du kan også velge her, hvis laget ikke får det til.</p>
    <div class="gmbrett" style="--kolonner:${kolonner.length}">${kolonner.map((k) => `<span>${trygg(delbar(k.navn))}</span>`).join('')}${ruter}</div>
    <div class="knapper"><button data-neste>Gi turen til neste lag</button><button data-resultat>Avslutt og vis resultatet</button></div>`;
}
// Bondesjakk: de ni rutene. Gamemaster kan velge for laget.
function sjakkbrett() {
  const { ruter, linje, ferdig } = t.jeopardy;
  const celler = ruter.map((r, i) => (r.eier
    ? `<button disabled class="${linje?.includes(i) ? 'vinn' : ''}" style="--lag:${lagfarge(r.eier.nr)}">${FIGUR[r.eier.figur]}<span>${trygg(r.eier.navn)}</span></button>`
    : `<button data-rute="${i}-0" ${ferdig ? 'disabled' : ''}>${trygg(delbar(r.navn))}</button>`)).join('');
  return `<p class="hvor">${ferdig ? 'Trykk nede til høyre for å vise resultatet.' : 'Du kan også velge her, hvis laget ikke får det til.'}</p>
    <div class="gmsjakk">${celler}</div>
    ${ferdig ? '' : '<div class="knapper"><button data-neste>Gi turen til neste lag</button><button data-resultat>Avslutt og vis resultatet</button></div>'}`;
}
function dom(s) {
  if (!t.jeopardy?.skriv || !s.svarer) return '';
  const svar = t.fase === 'dom' ? `«${trygg(s.skrevet)}»` : 'Skriver … Sier de svaret høyt, kan du dømme med en gang.';
  return `<div class="dom"><p><small>${trygg(s.svarer.navn)} ${t.fase === 'dom' ? 'svarte' : ''}</small>${svar}</p>
    <div class="knapper"><button class="ja" data-dom="1" data-lag="${s.svarer.nr}">✓ Godkjenn, ${t.jeopardy.form === 'bondesjakk' ? 'tar ruta' : `+${s.verdi}`}</button><button class="nei" data-dom="" data-lag="${s.svarer.nr}">✗ Feil${t.jeopardy.form === 'bondesjakk' ? '' : `, −${s.verdi}`}</button></div></div>`;
}

const aapne = new Set(); // lag der gamemasteren har brettet ut alle svarene

const svartekst = (h) => (h.jeopardy ? trygg(h.svar || 'Svarte ikke') : h.valg === null ? 'Svarte ikke' : h.slider ? trygg(h.svar) : `${BOKSTAV[h.valg]}: ${trygg(h.svar)}`);
const fortegn = (n) => (n > 0 ? `+${n}` : poeng(n));
const sek = (n) => `${String(n.toFixed(1)).replace('.', ',')} s`;

function lagrad(s) {
  const n = trygg(s.navn);
  const alle = t.historikk[s.nr] ?? [];
  const her = t.svarNaa?.[s.nr] ?? alle.find((h) => h.nr === t.nr);
  let naa = '';
  if (!['lobby', 'kategori', 'brett'].includes(t.fase) && t.nr && !(t.jeopardy && t.fase === 'slutt')) {
    if (her && (her.jeopardy || her.valg !== null)) naa = `<div class="svar ${her.riktig ? 'ja' : 'nei'}"><b>${her.slider ? (her.riktig ? '✓ Nær nok' : '✗ For langt unna') : her.riktig ? '✓ Riktig' : '✗ Feil'}</b> ${svartekst(her)} <small>${sek(her.sek)}, ${fortegn(her.poeng)} p${her.bonus ? `, ${her.rekke} på rad (${fortegn(her.bonus)})` : ''}</small></div>`;
    else naa = `<div class="svar tom">${!s.paa ? 'Frakoblet' : s.svarer ? 'Svarer nå' : t.jeopardy ? (t.fase === 'fasit' ? 'Buzzet ikke' : 'Har ikke buzzet') : t.fase === 'les' || t.fase === 'svar' ? 'Har ikke svart ennå' : 'Svarte ikke'}</div>`;
  } else if (!s.paa) naa = '<div class="svar tom">Frakoblet</div>';
  const rette = alle.filter((h) => h.riktig).length;
  const tidligere = alle.length ? `<details data-lag="${s.nr}" ${aapne.has(s.nr) ? 'open' : ''}><summary>Alle svar: ${rette} ${rette === 1 ? 'riktig' : 'riktige'}, ${alle.length - rette} feil</summary><ol>${alle.toReversed().map((h) => `<li class="${h.riktig ? 'ja' : 'nei'}"><span>Spm. ${h.nr}</span><span>${h.riktig ? '✓' : '✗'} ${svartekst(h)}</span><span>${fortegn(h.poeng)}</span></li>`).join('')}</ol></details>` : '';
  return `<li class="${s.paa ? '' : 'borte'}">
    <div class="linje">${FIGUR[s.figur]}<span class="navn">${n}<small>♪ Lyd ${s.lydnr + 1}</small></span>
      ${s.rekke >= t.rekkeregel.fra ? flamme(s.rekke, t.rekkeregel.fra) : ''}${t.fase === 'lobby' ? '' : `<button data-poeng="-50" data-nr="${s.nr}" aria-label="Trekk 50 poeng fra ${n}">−50</button><em>${poeng(s.poeng)}</em><button data-poeng="50" data-nr="${s.nr}" aria-label="Gi ${n} 50 poeng">+50</button>`}
      <button class="ut" data-fjern="${s.nr}" aria-label="Kast ut ${n}" title="Kast ut">×</button></div>
    ${naa}${tidligere}</li>`;
}

function folk() {
  const hva = ['lobby', 'brett'].includes(t.fase) || !t.nr || (t.jeopardy && t.fase === 'slutt') ? '' : `<p class="hjelp">Svar på spørsmål ${t.nr} og poeng totalt:</p>`;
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
let form = 'klassisk'; // eller 'jeopardy' eller 'bondesjakk'
const antallKategorier = () => (form === 'bondesjakk' ? 9 : Number($('kategorier').value));
const aktuelle = () => info.kategorier.filter((k) => passer(k, t?.quiz.tema ?? 'gutta') && (form === 'klassisk' || k.brett));
const delt = () => [aktuelle().filter((k) => k.vanlig), aktuelle().filter((k) => !k.vanlig)];
const sesong = () => (TEMAER[t?.quiz.tema ?? 'gutta'].sesong === 'paske' ? 'påske' : 'jul');
let andelVanlig = null; // null til gamemaster har valgt. Huskes som andel, så «alle» forblir alle når antallet endres.
const valgliste = (el, tall, vanlig) => {
  const naa = Number(el.value) || vanlig;
  const valgt = tall.includes(naa) ? naa : tall.at(-1);
  el.innerHTML = tall.map((n) => `<option ${n === valgt ? 'selected' : ''}>${n}</option>`).join('');
};
function fyllValg() {
  for (const b of $('spillform').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.form === form);
  $('svarform').hidden = form === 'klassisk';
  $('antallvalg').hidden = form !== 'klassisk';
  $('kategorier').parentElement.hidden = form === 'bondesjakk';
  valgliste($('kategorier'), (form === 'jeopardy' ? [2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 8, 10]).filter((n) => n <= aktuelle().length), 4);
  const n = antallKategorier();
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
$('kategorier').addEventListener('change', () => { fyllValg(); if (t) tegn(); });
$('spillform').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  form = b.dataset.form;
  fyllValg();
  if (t) tegn();
});
$('vanlige').addEventListener('change', () => { andelVanlig = Number($('vanlige').value) / antallKategorier(); fyllValg(); });

const VENTER = { brett: 'Laget velger …', prov: 'Laget svarer …', dom: 'Døm svaret først' };
const KNAPP = { lobby: 'Start quizen', svar: 'Vis fasit nå', buzz: 'Vis fasit nå', fasit: 'Neste spørsmål', tavle: 'Neste kategori', slutt: 'Ny runde' };

function tegn() {
  tegnUtseende();
  sett($('naa'), naa());
  const rullet = $('folk').scrollTop;
  if (sett($('folk'), folk()) && rullet) $('folk').scrollTo(0, rullet);
  const sjakkFerdig = t.fase === 'brett' && !!t.jeopardy?.ferdig;
  $('videre').textContent = sjakkFerdig || (t.fase === 'fasit' && t.nr >= t.antall && t.jeopardy?.form !== 'bondesjakk') ? 'Se hvem som vant' : t.jeopardy && t.fase === 'fasit' ? 'Tilbake til brettet' : KNAPP[t.fase] ?? VENTER[t.fase] ?? 'Vent litt …';
  $('videre').disabled = !(KNAPP[t.fase] || sjakkFerdig) || (t.fase === 'lobby' && !t.tavle.length);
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
  if (t.fase === 'lobby') gm('start', { antall: Number($('antall').value), kategorier: Number($('kategorier').value), vanlige: Number($('vanlige').value), ...(form !== 'klassisk' && { jeopardy: { skriv: !!$('skriv').value, form } }) });
  else gm('videre', { fase: t.fase, nr: t.nr });
}
$('videre').addEventListener('click', gaaVidere);
$('lyd').addEventListener('click', () => gm('lyd', { paa: !t?.lyd }));
$('aapnetv').addEventListener('click', () => window.open('/tv', 'julequiz-for-gutta-tv', 'popup,width=1280,height=720'));
// Egen fane, så quizen står klar i denne. Den nye fanen arver vertskoden.
$('aapnealle').addEventListener('click', () => window.open('/sporsmal', 'quiz-alle-sporsmal'));
// Reglene i samme design, åpnet på spillformen som er valgt.
$('aapneregler').addEventListener('click', () => window.open(`/regler?tema=${document.documentElement.dataset.tema ?? ''}#${form}`, 'quiz-regler'));
$('avbryt').addEventListener('click', () => { if (confirm('Avslutte quizen? Poengene forsvinner.')) gm('avbryt'); });
$('gm').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.poeng) gm('poeng', { nr: Number(b.dataset.nr), endring: Number(b.dataset.poeng) });
  if (b?.dataset.rute) {
    const [kategori, rad] = b.dataset.rute.split('-').map(Number);
    gm('velg-rute', { kategori, rad });
  }
  if (b?.dataset.dom !== undefined) gm('dom', { riktig: !!b.dataset.dom, lag: Number(b.dataset.lag) });
  if (b?.dataset.neste !== undefined) gm('neste-velger');
  if (b?.dataset.resultat !== undefined && confirm('Avslutte før brettet er tomt og vise resultatet?')) gm('resultat');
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
if (!info.vert) sporOmKode(info.kodefeil);
else {
  godtaKode();
  $('gm').hidden = $('bunn').hidden = false;
  fyllValg();
  egneSporsmal({ sett: (ny) => { info = ny; fyllValg(); tegn(); }, hode: kodehode, info });
  lytt(`/api/strom?rolle=gm&kode=${encodeURIComponent(kode)}`, {
    vedTilstand: (ny) => { const forste = !t; t = ny; tegn(); if (forste) hentUtseende(); },
    vedBrudd: (brutt) => melding(brutt ? 'Mistet kontakten med quizen. Prøver igjen …' : ''),
  });
}
