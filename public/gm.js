import '/kreverrom.js';
import { FIGUR, flamme } from '/figurer.js';
import { brukTema, holdPlass, merkTema, tema, temaknapper } from '/tema.js';
import { egneSporsmal } from '/egne.js';
import { egneQuizer } from '/egnequizer.js';
import { hent, lagre, lagringsvar, sporOmLagring } from '/lagring.js';
import { TEMAER, passer, vanligeAv } from '/temaer.js';
import { TIDER, rensTid, tiderFor } from '/tider.js';
import { ord } from '/ord.js';
import { tallTekst } from '/poengregel.js';
import { delbar, lagfarge, lytt, send, sett, verdtNaa, trygg, poeng, BOKSTAV, smalt } from '/strom.js';
import * as modus from '/gm-moduser.js';
import { BRETT, PLASS, paaRad } from '/moduser.js';
import { medRom, nokkel, rom, vertshode, visStengt } from '/rom.js';

const $ = (id) => document.getElementById(id);
const melding = (t) => { $('melding').textContent = t; };
// Gir tilbake svaret fra serveren, eller null når det gikk galt.
const gm = (hva, data, forsok) => send(`vert/${hva}`, data, vertshode, forsok)
  .then((svar) => { melding(''); return svar; })
  .catch((e) => { melding(e instanceof TypeError ? 'Får ikke kontakt med quizen. Prøv igjen.' : e.message); return null; });

let t = null;
let info;

function statuslinje() {
  const s = t.sporsmal;
  if (t.modus && !s && t.fase !== 'slutt') return modus.status(t);
  if (t.modus && s && t.fase === 'svar') return `${s.antallSvart} av ${t.modus.igjen} levende {lag|spillere} har svart`;
  if (t.modus?.ferdig && t.fase === 'fasit') return t.modus.igjen === 1 ? `${trygg(t.tavle[0].navn)} er siste {lag|spiller} som står` : 'Spillet er ferdig';
  const rette = t.tavle.filter((x) => t.svarNaa?.[x.nr]?.riktig).length;
  return {
    lobby: t.tavle.length > PLASS[form] ? `${t.tavle.length} {lag|spillere} er med, men denne spillformen tar høyst ${PLASS[form]}` : t.tavle.length ? `${t.tavle.length} {lag|${t.tavle.length === 1 ? 'spiller' : 'spillere'}} er {klare|${t.tavle.length === 1 ? 'klar' : 'klare'}}` : 'Venter på {lagene|spillerne}',
    kategori: 'Viser kategoriplakaten',
    les: ordForOrd() ? 'Spørsmålet kommer ord for ord, og buzzeren er åpen' : 'Alle leser, svarknappene er låst',
    svar: `${s?.antallSvart} av ${t.tavle.length} {lag|spillere} har svart`,
    fasit: `${rette} av ${t.tavle.length} ${s?.slider ? 'var nær nok til å få poeng' : 'svarte riktig'}`,
    tavle: 'Poengtavla vises på storskjermen',
    slutt: 'Quizen er ferdig',
    brett: t.jeopardy?.ferdig ? (t.jeopardy.linje ? `${paaRad(t.jeopardy.rad)}! Spillet er avgjort` : 'Brettet er fullt') : `${trygg(t.jeopardy?.velger?.navn ?? 'Ingen')} velger på mobilen`,
    buzz: 'Buzzeren er åpen',
    prov: t.jeopardy?.form === 'bondesjakk' && !s?.bommet.length ? `${trygg(s?.svarer?.navn)} har tur og svarer` : `${trygg(s?.svarer?.navn)} var først og svarer nå`,
    dom: `Godkjenner du svaret til ${trygg(s?.svarer?.navn)}?`,
  }[t.fase];
}

// Jeopardy: spørsmålet er på vei fram på storskjermen.
const ordForOrd = () => t.fase === 'les' && !!t.sporsmal?.ord && t.sporsmal.ord.vist < t.sporsmal.ord.antall;

function naa() {
  const status = `<div class="status"><span>${statuslinje()}</span><b class="tid"></b></div>`;
  if (t.fase === 'lobby') {
    const a = t.bli;
    const kort = (u) => trygg(u.replace(/^https?:\/\//, ''));
    const valg = info.adresser.map((u, i) => `<option value="${i}" ${u === a?.base ? 'selected' : ''}>${kort(u)}</option>`).join('');
    return `${status}      <div class="lenker"><div class="qr">${a?.qr ?? ''}</div><dl>
        <div><dt>1. Storskjermen</dt><dd><small>Åpne den, dra vinduet over på TV-en og klikk i det.${a ? ` Har TV-en egen nettleser: gå til <strong>${kort(a.base)}/tv</strong> og skriv <strong>${rom}</strong>.` : ''}</small></dd></div>
        <div><dt>2. {Lagene|Spillerne}</dt><dd>${a ? `<strong>${kort(a.url)}</strong>` : 'Fant ikke noe nettverk. Koble til wifi og start quizen på nytt.'}<small>{Ett lag|Én spiller} per mobil. De skanner koden på TV-en.${a?.hostet ? '' : ' Mobilene må være på samme nett som denne maskinen.'}</small></dd></div>
        ${info.adresser.length > 1 ? `<div><dt><label for="adr">Virker ikke koden? Prøv en annen adresse</label></dt><dd><select id="adr">${valg}</select></dd></div>` : ''}
        <div><dt>3. Velg antall nede til høyre og start</dt><dd><small>${modus.HJELP[form] ?? (form === 'bondesjakk' ? `${side() ** 2} ruter med hver sin kategori. Er dere flere enn to, passer et større brett bedre. {Laget|Spilleren} som har tur, velger rute og svarer først. Feil svar gir de andre sjansen til å stjele ruta med buzzeren. ${paaRad(rad())} vinner, og blir brettet fullt, vinner {laget|den} med flest ruter. ` : form === 'jeopardy' ? `Det blir fem spørsmål i hver kategori, ${5 * antallKategorier()} til sammen. Spørsmålet kommer ord for ord, og buzzeren er åpen hele tida. Riktig svar gir poengene på ruta, feil svar trekker like mange. ` : `Tre riktige på rad gir ${t.rekkeregel.bonus} ekstra poeng, og bonusen øker med ${t.rekkeregel.bonus} for hvert nye, opp til ${t.rekkeregel.maks}. ${t.auto ? 'Automatisk gamemaster: Quizen går videre av seg selv etter start, og du kan være med og spille. ' : ''}`)}Høyst ${PLASS[form]} {lag|spillere}. ${egenNaa() ? egenTekst() : modus.FORMER[form].kategorier ? delt()[1].length ? `Kategoriene trekkes blant ${delt()[0].length} vanlige og ${delt()[1].length} med ${sesong()}. Du velger hvor mange som skal være vanlig quiz.` : `Kategoriene trekkes blant ${delt()[0].length} vanlige. Kategorier som handler om jul eller påske, er ikke med i dette temaet.` : ''}</small></dd></div>
      </dl></div>`;
  }
  if (t.modus && !t.sporsmal && t.fase !== 'slutt') return status + modus.naa(t);
  if (t.fase === 'brett') return status + (t.jeopardy.form === 'bondesjakk' ? sjakkbrett() : brett());
  const runde = `<p class="hvor">Kategoriene i runden: ${t.kategorier.map(trygg).join(', ')}</p>`;
  if (t.kategori) return `${status}<p class="hvor">Kategori ${t.kategori.nr} av ${t.kategori.antall}</p><p class="tekst">${trygg(t.kategori.navn)}</p>${runde}`;
  if (!t.sporsmal) return `${status}<p class="hvor">Etter ${t.modus && t.modus.form !== 'overlev' ? 'runde' : 'spørsmål'} ${t.nr}${t.antall ? ` av ${t.antall}` : ''}</p>${t.kategorier.length ? runde : ''}`;
  const s = t.sporsmal;
  const svar = s.alternativer.map((a, i) => `<li class="${i === s.fasit ? 'rett' : s.feilValg?.includes(i) ? 'strok' : ''}"><b>${BOKSTAV[i]}</b>${trygg(a)}</li>`).join('');
  const fasit = s.slider
    ? `<ul class="svarliste">${s.fasit === undefined ? '' : `<li class="rett">${trygg(tallTekst(s.fasit, s.slider.enhet))}</li>`}<li>Skala: ${tallTekst(s.slider.min)} til ${trygg(tallTekst(s.slider.maks, s.slider.enhet))}</li></ul>`
    : `<ul class="svarliste">${svar || `<li class="rett">${trygg(s.fasitTekst)}</li>`}</ul>`;
  const verdt = t.jeopardy?.form === 'bondesjakk' ? '' : s.verdi ? ` · ${s.verdi} poeng` : t.fase === 'fasit' ? '' : ' · verdt <strong class="verdt"></strong> poeng nå';
  return `${status}<p class="hvor">Spørsmål ${t.nr}${t.antall ? ` av ${t.antall}` : ''} · ${trygg(s.tema)}${verdt}</p>
    <p class="tekst">${trygg(s.tekst)}</p>${dom(s)}${fasit}
    ${s.fasit === undefined && t.auto ? '<p class="fakta"><strong>Fasiten er skjult</strong>Quizen går av seg selv, så du kan være med og spille. Fasiten kommer når alle har svart eller tida er ute.</p>' : `<p class="fakta"><strong>Til opplesning etterpå</strong>${trygg(s.fakta)}</p>`}`;
}

// ---------- Jeopardy ----------
// Gamemaster kan velge for laget, gi turen videre eller stoppe før brettet er tomt.
function brett() {
  const { brett: kolonner } = t.jeopardy;
  const ruter = kolonner[0].ruter.map((_, r) => kolonner.map((k, i) => `<button data-rute="${i}-${r}" ${k.ruter[r] ? '' : 'disabled'} aria-label="${trygg(k.navn)} for ${(r + 1) * 100}">${k.ruter[r] ?? '–'}</button>`).join('')).join('');
  return `<p class="hvor">${t.nr} av ${t.antall} ruter er tatt. Du kan også velge her, hvis {laget|spilleren} ikke får det til.</p>
    <div class="gmbrett" style="--kolonner:${kolonner.length}">${kolonner.map((k) => `<span>${trygg(delbar(k.navn))}</span>`).join('')}${ruter}</div>
    <div class="knapper"><button data-neste>Gi turen til neste{ lag|}</button><button data-resultat>Avslutt og vis resultatet</button></div>`;
}
// Bondesjakk: brettet. Gamemaster kan velge for laget.
function sjakkbrett() {
  const { ruter, linje, ferdig, side: bredde, rad: trengs } = t.jeopardy;
  const celler = ruter.map((r, i) => (r.eier
    ? `<button disabled class="${linje?.includes(i) ? 'vinn' : ''}" style="--lag:${lagfarge(r.eier.nr)}">${FIGUR[r.eier.figur]}<span>${trygg(r.eier.navn)}</span></button>`
    : `<button data-rute="${i}-0" ${ferdig ? 'disabled' : ''}>${trygg((bredde > 3 ? smalt : delbar)(r.navn))}</button>`)).join('');
  return `<p class="hvor">${ferdig ? 'Trykk nede til høyre for å vise resultatet.' : `${paaRad(trengs)} vinner. Du kan også velge her, hvis {laget|spilleren} ikke får det til.`}</p>
    <div class="gmsjakk" style="--side:${bredde}">${celler}</div>
    ${ferdig ? '' : '<div class="knapper"><button data-neste>Gi turen til neste{ lag|}</button><button data-resultat>Avslutt og vis resultatet</button></div>'}`;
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
  const liv = t.modus?.form === 'overlev';
  if (t.modus && !liv) naa = modus.lagstatus(t, s);
  else if (liv && s.liv === 0 && !(t.fase === 'fasit' && s.ut === t.nr)) naa = `<div class="svar tom">${s.ut ? `Ute siden spørsmål ${s.ut}` : 'Ute'}</div>`;
  else if (!['lobby', 'kategori', 'brett'].includes(t.fase) && t.nr && !(t.jeopardy && t.fase === 'slutt')) {
    if (her && (her.jeopardy || her.valg !== null)) naa = `<div class="svar ${her.riktig ? 'ja' : 'nei'}"><b>${her.slider ? (her.riktig ? '✓ Nær nok' : '✗ For langt unna') : her.riktig ? '✓ Riktig' : '✗ Feil'}</b> ${svartekst(her)} <small>${sek(her.sek)}, ${fortegn(her.poeng)} p${her.bonus ? `, ${her.rekke} på rad (${fortegn(her.bonus)})` : ''}</small></div>`;
    else naa = `<div class="svar tom">${!s.paa ? 'Frakoblet' : s.svarer ? 'Svarer nå' : t.jeopardy ? (t.fase === 'fasit' ? 'Buzzet ikke' : 'Har ikke buzzet') : s.svart ? 'Har svart' : t.fase === 'les' || t.fase === 'svar' ? 'Har ikke svart ennå' : 'Svarte ikke'}</div>`;
  } else if (!s.paa) naa = '<div class="svar tom">Frakoblet</div>';
  const rette = alle.filter((h) => h.riktig).length;
  const tidligere = alle.length ? `<details data-lag="${s.nr}" ${aapne.has(s.nr) ? 'open' : ''}><summary>Alle svar: ${rette} ${rette === 1 ? 'riktig' : 'riktige'}, ${alle.length - rette} feil</summary><ol>${!aapne.has(s.nr) ? '' : alle.toReversed().map((h) => `<li class="${h.riktig ? 'ja' : 'nei'}"><span>Spm. ${h.nr}</span><span>${h.riktig ? '✓' : '✗'} ${svartekst(h)}</span><span>${fortegn(h.poeng)}</span></li>`).join('')}</ol></details>` : '';
  return `<li class="${s.paa ? '' : 'borte'}">
    <div class="linje">${FIGUR[s.figur]}<span class="navn">${n}<small>♪ Lyd ${s.lydnr + 1}</small></span>
      ${s.rekke >= t.rekkeregel.fra ? flamme(s.rekke, t.rekkeregel.fra) : ''}${t.fase === 'lobby' ? '' : liv ? modus.livknapper(t, s) : `<button data-poeng="-50" data-nr="${s.nr}" aria-label="Trekk 50 poeng fra ${n}">−50</button><em>${poeng(s.poeng)}</em><button data-poeng="50" data-nr="${s.nr}" aria-label="Gi ${n} 50 poeng">+50</button>`}
      <button class="ut" data-fjern="${s.nr}" aria-label="Kast ut ${n}" title="Kast ut">×</button></div>
    ${naa}${tidligere}</li>`;
}

function folk() {
  const hva = ['lobby', 'brett'].includes(t.fase) || !t.nr || (t.jeopardy && t.fase === 'slutt') || (t.modus && !t.sporsmal) ? '' : t.modus ? `<p class="hjelp">Svar på spørsmål ${t.nr} og liv igjen:</p>` : `<p class="hjelp">Svar på spørsmål ${t.nr} og poeng totalt:</p>`;
  return `<h2>{Lag|Spillere} (${t.tavle.length})</h2>${hva}${t.tavle.length ? `<ul class="spillere">${t.tavle.map(lagrad).join('')}</ul>` : '<p>Ingen ennå. Pinlig stille her.</p>'}
    <p class="hjelp"><kbd>Mellomrom</kbd> går videre. <kbd>M</kbd> slår lyden på TV-en av og på.</p>`;
}

// ---------- navn og tema ----------
// Rommet lages med temaet fra forsiden. Endres det her, husker nettleseren det til neste rom.
const HUSK = 'quiz-utseende';
$('temaer').innerHTML = temaknapper();
let sist = null; // det som gjelder i rommet, med valg serveren ikke har svart på ennå
function velgUtseende(valg) {
  gm('utseende', valg);
  sist = { ...sist, ...valg };
  lagre(HUSK, sist);
}
// Serveren er ny for siden. Har den startet på nytt, får rommet tilbake det som gjaldt.
function hentUtseende() {
  const valg = sist ?? (t.quiz.valgt ? null : hent(HUSK));
  if (valg) gm('utseende', valg);
}
$('temaer').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) velgUtseende({ tema: b.dataset.tema }); });
$('ordvalg').addEventListener('change', (e) => velgUtseende({ ord: e.target.value }));
$('quiznavn').addEventListener('change', (e) => velgUtseende({ navn: e.target.value }));
$('quiznavn').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
function tegnUtseende() {
  const nyttDesign = brukTema(t.quiz, 'Gamemaster – ');
  if (nyttDesign || $('ordvalg').value !== t.quiz.ord) { $('ordvalg').value = t.quiz.ord; fyllValg(); }
  $('utseende').hidden = $('egnekort').hidden = t.fase !== 'lobby';
  merkTema($('temaer'), t.quiz.tema);
  $('quiznavn').placeholder = tema.quiz;
  if (document.activeElement !== $('quiznavn')) $('quiznavn').value = t.quiz.eget;
}

// ---------- antall kategorier og spørsmål ----------
let form = 'klassisk'; // eller en av de andre i FORMER i gm-moduser.js
const valgtAntall = {}; // det gamemaster sist valgte i hver spillform
// Brettet i Bondesjakk. På det minste er det alltid tre på rad.
const side = () => Number($('side').value) || BRETT[0];
const rad = () => (side() > 3 ? Number($('rad').value) : 3);
const PASSER = { 3: 'best for to', 4: 'best for 3–4', 5: 'best for 5 eller flere' };
const antallKategorier = () => (form === 'bondesjakk' ? side() ** 2 : egenNaa() ? Math.min(egenNaa().length, form === 'jeopardy' ? 6 : Infinity) : Number($('kategorier').value));

// Egne quizer: kategorier gamemaster har valgt selv, i fast rekkefølge. Så mange trenger hver spillform.
const TRENGER = { klassisk: 1, jeopardy: 2, bondesjakk: BRETT[0] ** 2 };
let quizer = null; // vinduet i egnequizer.js
let valgtQuiz = ''; // id-en til quizen som er valgt, eller tom når kategoriene skal trekkes
const innhold = (q) => q.kategorier.map((navn) => info.kategorier.find((k) => k.navn === navn)).filter((k) => k && (form === 'klassisk' || k.brett));
const passerNaa = (q) => form in TRENGER && innhold(q).length >= TRENGER[form];
const egenQuiz = () => quizer?.alle().find((q) => q.id === valgtQuiz && passerNaa(q));
const egenNaa = () => { const q = egenQuiz(); return q && innhold(q); };
const TRENGERTEKST = { jeopardy: 'Jeopardy trenger minst 2 kategorier', bondesjakk: 'Bondesjakk trenger minst 9 kategorier' };
// Ruta under deltakerlisten i lobbyen: quizene gamemaster har laget. Er ingen valgt, trekkes kategoriene som ellers.
function tegnEgenvalg() {
  const alle = quizer?.alle() ?? [];
  const kan = form in TRENGER;
  const naa = egenQuiz()?.id;
  sett($('egnehjelp'), !kan ? 'Egne quizer virker i klassisk quiz, Jeopardy og Bondesjakk.'
    : !alle.length ? 'Bestem kategoriene selv, i den rekkefølgen du vil. Da kan du bruke quizen igjen senere.'
      : naa ? 'Trykk på quizen en gang til for å bruke tilfeldige kategorier i stedet.'
        : 'Trykk på quizen dere skal spille. Velger du ingen, trekkes kategoriene tilfeldig.');
  const linje = (q) => (!kan || passerNaa(q) ? `${q.kategorier.length} ${q.kategorier.length === 1 ? 'kategori' : 'kategorier'}: ${q.kategorier.map(trygg).join(', ')}` : TRENGERTEKST[form] ?? 'Kategoriene finnes ikke lenger');
  sett($('egenliste'), alle.map((q) => `<li><button type="button" data-velg="${trygg(q.id)}" aria-pressed="${q.id === naa}" ${passerNaa(q) ? '' : 'disabled'}><span>${q.id === naa ? '✓ ' : ''}${trygg(q.navn)}</span><small>${linje(q)}</small></button></li>`).join(''));
}
function egenTekst() {
  const alle = egenNaa();
  const med = alle.slice(0, antallKategorier());
  return `<strong>${trygg(egenQuiz().navn)}</strong> er valgt, med ${med.map((k) => trygg(k.navn)).join(', ')}.${med.length < alle.length ? ` De ${alle.length - med.length} siste får ikke plass.` : ''}`;
}
const aktuelle = () => info.kategorier.filter((k) => passer(k, t?.quiz.tema ?? 'gutta') && (!['jeopardy', 'bondesjakk'].includes(form) || k.brett));
const delt = () => [aktuelle().filter((k) => k.vanlig), aktuelle().filter((k) => !k.vanlig)];
const sesong = () => (TEMAER[t?.quiz.tema ?? 'gutta'].sesong === 'paske' ? 'påske' : 'jul');
let andelVanlig = null; // null til gamemaster har valgt. Huskes som andel, så «alle» forblir alle når antallet endres.
const valgliste = (el, tall, vanlig, naa = Number(el.value) || vanlig) => {
  const valgt = tall.includes(naa) ? naa : tall.at(-1);
  el.innerHTML = tall.map((n) => `<option ${n === valgt ? 'selected' : ''}>${n}</option>`).join('');
};
function fyllValg() {
  for (const b of $('spillform').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.form === form);
  const f = modus.FORMER[form];
  tegnTider();
  tegnEgenvalg();
  const egen = egenNaa();
  $('svarform').hidden = !['jeopardy', 'bondesjakk'].includes(form);
  $('antallvalg').hidden = !f.tall;
  $('antallnavn').textContent = ord(f.tall ?? '');
  $('kategorier').parentElement.hidden = form === 'bondesjakk' || !f.kategorier || !!egen;
  $('vanlige').parentElement.hidden = !f.kategorier || !!egen;
  $('vanlige').parentElement.style.visibility = delt()[1].length ? '' : 'hidden'; // jobbtemaet har bare vanlige, men feltet holder plassen så bunnlinja står stille
  valgliste($('kategorier'), (form === 'jeopardy' ? [2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 8, 10]).filter((n) => n <= aktuelle().length), 4);
  if (form === 'bondesjakk') {
    const mulige = BRETT.filter((x) => x * x <= (egen ?? aktuelle()).length);
    const naa = mulige.includes(side()) ? side() : mulige.at(-1);
    $('side').innerHTML = mulige.map((x) => `<option value="${x}" ${x === naa ? 'selected' : ''}>${x} × ${x}, ${PASSER[x]}</option>`).join('');
  }
  for (const el of document.querySelectorAll('.brettvalg')) el.hidden = form !== 'bondesjakk' || (el.id === 'radvalg' && side() < 4);
  const n = antallKategorier();
  const [vanlige, andre] = delt();
  // Påske har bare to kategorier, så der må resten være vanlige.
  const fra = Math.max(0, n - andre.length);
  const til = Math.min(n, vanlige.length);
  const valgt = Math.min(til, Math.max(fra, andelVanlig === null ? vanligeAv(n) : Math.round(andelVanlig * n)));
  const navn = (v) => (v === 0 ? `Ingen, bare ${sesong()}` : v === n ? `Alle, ingen ${sesong()}` : `${v} av ${n}`);
  $('vanlige').innerHTML = Array.from({ length: til - fra + 1 }, (_, i) => fra + i).map((v) => `<option value="${v}" ${v === valgt ? 'selected' : ''}>${navn(v)}</option>`).join('');
  if (f.tall && form !== 'klassisk') return valgliste($('antall'), f.valg, f.vanlig, valgtAntall[form] ?? f.vanlig);
  if (egen) {
    // Minst ett spørsmål fra hver kategori, og ikke flere enn det finnes.
    const finnes = egen.reduce((sum, k) => sum + k.antall, 0);
    const mulige = modus.FORMER.klassisk.valg.filter((x) => x >= egen.length && x <= finnes);
    const valgt = valgtAntall.klassisk ?? 20;
    return valgliste($('antall'), mulige.length ? mulige : [finnes], 20, mulige.includes(valgt) ? valgt : mulige[0]);
  }
  // Bare antall som det finnes nok spørsmål til, også om de minste kategoriene blir trukket.
  const minst = (liste, antall) => liste.map((k) => k.antall).sort((a, b) => a - b).slice(0, antall).reduce((a, b) => a + b, 0);
  valgliste($('antall'), f.tall ? f.valg.filter((x) => x <= minst(vanlige, valgt) + minst(andre, n - valgt)) : [20], 20, valgtAntall.klassisk ?? 20);
}
$('egenliste').addEventListener('click', (e) => {
  const velg = e.target.closest('button')?.dataset.velg;
  if (!velg) return;
  valgtQuiz = egenQuiz()?.id === velg ? '' : velg; // et trykk til tar valget bort
  fyllValg();
  if (t) tegn();
  if (!e.detail) [...$('egenliste').querySelectorAll('button')].find((b) => b.dataset.velg === velg)?.focus(); // valgt med tastaturet
});
$('lagquiz').addEventListener('click', () => quizer.vis(''));
$('antall').addEventListener('change', () => { valgtAntall[form] = Number($('antall').value); });
$('kategorier').addEventListener('change', () => { fyllValg(); if (t) tegn(); });
for (const felt of ['side', 'rad']) $(felt).addEventListener('change', () => { fyllValg(); if (t) tegn(); });
$('spillform').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  form = b.dataset.form;
  fyllValg();
  if (t) tegn();
});
$('vanlige').addEventListener('change', () => { andelVanlig = Number($('vanlige').value) / antallKategorier(); fyllValg(); });

// ---------- nedtellingene ----------
// Tidene huskes for hver spillform i denne nettleseren, og sendes med når quizen starter.
const HUSK_TIDER = 'quiz-tider';
let egneTider = hent(HUSK_TIDER) ?? {}; // { klassisk: { svar: 30 } }, bare det gamemaster har endret
const aktuelleTider = (auto = !!t?.auto) => Object.entries(tiderFor(form, !!$('skriv').value, auto));
const tid = (navn) => rensTid(navn, egneTider[form]?.[navn]);
function lagreTider(endret) {
  egneTider = { ...egneTider, [form]: endret };
  lagre(HUSK_TIDER, egneTider);
  tegnTider();
}
// Feltene bygges bare på nytt når spillformen endres, så man ikke mister plassen mens man skriver.
function tegnTider() {
  const alle = aktuelleTider();
  sett($('tider'), `${alle.map(([navn, tekst]) => `<label>${tekst}<span><input type="number" inputmode="${TIDER[navn].desimaler ? 'decimal' : 'numeric'}" step="${10 ** -(TIDER[navn].desimaler ?? 0)}" data-tid="${navn}" min="${TIDER[navn].min}" max="${TIDER[navn].maks}"> sek</span></label>`).join('')}<button type="button">Vanlige tider</button>`);
  for (const el of $('tider').querySelectorAll('input')) if (el.value !== String(tid(el.dataset.tid))) el.value = tid(el.dataset.tid);
  $('tider').querySelector('button').hidden = alle.every(([navn]) => tid(navn) === TIDER[navn].vanlig);
}
$('tider').addEventListener('change', (e) => {
  const { tid: navn } = e.target.dataset;
  lagreTider({ ...egneTider[form], [navn]: rensTid(navn, e.target.value === '' ? null : Number(e.target.value)) });
});
$('tider').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('tider').addEventListener('click', (e) => { if (e.target.closest('button')) lagreTider({}); });
$('skriv').addEventListener('change', tegnTider);

const VENTER = { brett: '{Laget|Spilleren} velger …', prov: '{Laget|Spilleren} svarer …', dom: 'Døm svaret først' };
const KNAPP = { lobby: 'Start quizen', svar: 'Vis fasit nå', buzz: 'Vis fasit nå', fasit: 'Neste spørsmål', tavle: 'Neste kategori', slutt: 'Ny runde', ...modus.KNAPPER };

let autoVist = false;
function tegn() {
  tegnUtseende();
  sett($('naa'), naa());
  modus.etterNaa(t);
  const rullet = $('folk').scrollTop;
  if (sett($('folk'), folk()) && rullet) $('folk').scrollTo(0, rullet);
  const sjakkFerdig = t.fase === 'brett' && !!t.jeopardy?.ferdig;
  const ferdig = t.modus?.ferdig ?? (t.antall !== null && t.nr >= t.antall);
  $('videre').textContent = ord(sjakkFerdig || (t.fase === 'fasit' && ferdig && t.jeopardy?.form !== 'bondesjakk') ? 'Se hvem som vant' : t.jeopardy && t.fase === 'fasit' ? 'Tilbake til brettet' : t.fase === 'fasit' && t.modus && !t.sporsmal ? 'Neste runde' : KNAPP[t.fase] ?? VENTER[t.fase] ?? 'Vent litt …');
  $('videre').disabled = !(KNAPP[t.fase] || sjakkFerdig) || (t.fase === 'lobby' && !t.tavle.length);
  $('valgene').hidden = t.fase !== 'lobby';
  $('avbryt').hidden = t.fase === 'lobby';
  $('steng').hidden = t.fase !== 'lobby';
  $('aapnepaanytt').hidden = t.fase === 'lobby' || !t.tilbake.length;
  // Bare klassisk quiz kan gå av seg selv.
  $('styring').hidden = t.fase === 'lobby' ? form !== 'klassisk' : !!(t.jeopardy || t.modus) || t.fase === 'slutt';
  // Før start står valget ved spillformene, og under quizen ved siden av knappen som går videre.
  if (t.fase === 'lobby') { if (!$('spillform').contains($('styring'))) $('spillform').append($('styring')); } else if ($('styring').nextElementSibling !== $('videre')) $('videre').before($('styring'));
  $('auto').value = t.auto ? '1' : '';
  if (autoVist !== t.auto) { autoVist = t.auto; tegnTider(); } // fasiten og poengtavla har bare tider når quizen går av seg selv
  $('lyd').textContent = `Lyd på TV: ${t.lyd ? 'på' : 'av'}`;
  $('lyd').setAttribute('aria-pressed', t.lyd);
  hold();
  tikk();
}
// Temaet byttes bare i lobbyen.
function hold() {
  if (t?.fase === 'lobby') holdPlass('header h1, #rom, #verktoy > *, .navnefelt label, #ordvalg, #spillform > *, #spillform select, #tider > *, #egnekorttittel, #lagquiz, #bunn .knapp, #valgene > *', 'header p, #naa dt, #naa dd, #folk p, #egnehjelp');
}
addEventListener('resize', hold);

function tikk() {
  const el = document.querySelector('#naa .tid');
  const v = document.querySelector('#naa .verdt');
  if (v && t?.sporsmal) v.textContent = verdtNaa(t);
  if (!el || !t) return;
  const sek = t.frist && !ordForOrd() ? Math.max(0, Math.ceil((t.frist - performance.now()) / 1000)) : null;
  el.textContent = sek ?? '';
  el.parentElement.classList.toggle('haster', t.fase === 'svar' && sek <= 5);
}
setInterval(tikk, 200);

let gaar = false; // venter på svar fra serveren, så et dobbelttrykk teller én gang
async function gaaVidere() {
  if (!t || gaar || $('videre').disabled) return;
  gaar = true;
  const gammel = performance.now() - t.mottatt > 2000;
  const svar = await videre();
  gaar = false;
  if (svar?.tatt === false && gammel) melding('Denne siden hang etter, og er oppdatert nå. Prøv igjen.');
}
function videre() {
  if (t.fase === 'lobby') return gm('start', { antall: Number($('antall').value), kategorier: Number($('kategorier').value), vanlige: Number($('vanlige').value), tider: Object.fromEntries(aktuelleTider(true).map(([navn]) => [navn, tid(navn)])), ...(egenNaa() && { egen: egenNaa().map((k) => k.navn) }), ...(modus.erModus(form) ? { modus: form } : form !== 'klassisk' && { jeopardy: { skriv: !!$('skriv').value, form, ...(form === 'bondesjakk' && { side: side(), rad: rad() }) } }) }, 3);
  return gm('videre', { fase: t.fase, nr: t.nr }, 3);
}

// ---------- spill på nytt ----------
let paaNyttRunde = 0; // spørsmålet vi var på da valget ble åpnet
$('aapnepaanytt').addEventListener('click', () => {
  paaNyttRunde = t.runde;
  $('paanyttvalg').innerHTML = t.tilbake.map((b, i) => `<button type="button" data-steg="${i}"><b>${i ? 'Tilbake til' : 'Spill'} ${t.modus && t.modus.form !== 'overlev' ? 'runde' : 'spørsmål'} ${b.nr}${i ? '' : ' på nytt'}</b><span>${trygg(b.tekst)}</span></button>`).join('');
  $('paanytt').showModal();
});
$('lukkpaanytt').addEventListener('click', () => $('paanytt').close());
$('paanyttvalg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $('paanytt').close();
  gm('paa-nytt', { steg: Number(b.dataset.steg), runde: paaNyttRunde });
});
$('videre').addEventListener('click', gaaVidere);
$('lyd').addEventListener('click', () => gm('lyd', { paa: !t?.lyd }));
$('auto').addEventListener('change', (e) => { gm('automatisk', { paa: !!e.target.value }); e.target.blur(); }); // så mellomrom styrer quizen igjen
const medTema = (sti) => `${sti}&tema=${document.documentElement.dataset.tema ?? ''}`; // så siden starter i riktig tema
$('aapnetv').addEventListener('click', () => window.open(medTema(`/tv?rom=${rom}`), `quiz-tv-${rom}`, 'popup,width=1280,height=720'));
// Egen fane, så quizen står klar i denne.
$('aapnealle').addEventListener('click', () => window.open(medTema(`/sporsmal?rom=${rom}`), `quiz-sporsmal-${rom}`));
// Reglene i samme design, åpnet på spillformen som er valgt.
$('aapneregler').addEventListener('click', () => window.open(`/regler?tema=${document.documentElement.dataset.tema ?? ''}&ord=${t?.quiz.ord ?? ''}#${form}`, 'quiz-regler'));
$('avbryt').addEventListener('click', () => { if (confirm('Avslutte quizen og gå tilbake til lobbyen? Poengene forsvinner.')) gm('avbryt'); });
$('steng').addEventListener('click', () => { if (confirm(ord(`Stenge rom ${rom}? Alle {lagene|spillerne} blir koblet fra, og koden slutter å virke. Egne spørsmål blir tatt vare på.`))) gm('steng'); });
$('gm').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.poeng) gm('poeng', { nr: Number(b.dataset.nr), endring: Number(b.dataset.poeng) });
  if (b?.dataset.liv) gm('liv', { nr: Number(b.dataset.nr), endring: Number(b.dataset.liv) });
  if (b?.dataset.godkjenn) gm('godkjenn', { gjett: Number(b.dataset.godkjenn) });
  if (b?.dataset.rute) {
    const [kategori, rad] = b.dataset.rute.split('-').map(Number);
    gm('velg-rute', { kategori, rad });
  }
  if (b?.dataset.dom !== undefined) gm('dom', { riktig: !!b.dataset.dom, lag: Number(b.dataset.lag) });
  if (b?.dataset.neste !== undefined) gm('neste-velger');
  if (b?.dataset.resultat !== undefined && confirm(t.modus ? 'Avslutte her og vise resultatet?' : 'Avslutte før brettet er tomt og vise resultatet?')) gm('resultat');
  if (b?.dataset.fjern) {
    const s = t.tavle.find((x) => x.nr === Number(b.dataset.fjern));
    if (s && (t.fase === 'lobby' || confirm(`Kaste ut ${s.navn}? Poengene forsvinner.`))) gm('fjern', { nr: s.nr });
  }
});
$('gm').addEventListener('toggle', (e) => {
  const nr = Number(e.target.dataset?.lag);
  if (!nr || aapne.has(nr) === e.target.open) return;
  aapne[e.target.open ? 'add' : 'delete'](nr);
  tegn(); // svarene lages først når listen åpnes
}, true);
$('gm').addEventListener('change', (e) => { if (e.target.id === 'adr') gm('adresse', { nr: Number(e.target.value) }); });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest('button, select, input, summary, dialog')) return;
  if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); gaaVidere(); }
  if (e.key.toLowerCase() === 'm') $('lyd').click();
});
// Etter et museklikk skal mellomrom styre quizen, ikke knappen man sist traff.
addEventListener('click', (e) => { if (e.detail) document.activeElement?.closest('button, summary')?.blur(); });

$('rom').textContent = `Rom ${rom}`;
info = await fetch(medRom('/api/info'), { headers: vertshode }).then((r) => r.json());
if (info.borte) visStengt();
else if (!info.vert) { brukTema(info.quiz, 'Gamemaster – '); $('ikkevert').hidden = false; }
else {
  $('gm').hidden = $('bunn').hidden = false;
  const vedLagring = (svar) => {
    if (svar === 'ja') { // ta vare på det som alt er valgt
      if (t?.quiz.valgt) lagre(HUSK, sist);
      lagre(HUSK_TIDER, egneTider);
    }
    quizer.lagreAlt();
  };
  quizer = egneQuizer({
    info,
    endreLagring: () => sporOmLagring(vedLagring),
    vedEndring: (id) => {
      if (id) valgtQuiz = id;
      fyllValg();
      if (t) tegn();
      return !!id && egenQuiz()?.id === id;
    },
  });
  fyllValg();
  if (!lagringsvar()) sporOmLagring(vedLagring);
  egneSporsmal({ sett: (ny) => { info = ny; quizer.nyInfo(ny); fyllValg(); tegn(); }, hode: vertshode, info });
  lytt(`/api/strom?rolle=gm&nokkel=${encodeURIComponent(nokkel)}`, {
    vedTilstand: (ny) => { const nyServer = t?.okt !== ny.okt; ny.historikk ??= t?.historikk ?? {}; t = ny; tegn(); if (nyServer) hentUtseende(); sist = { tema: t.quiz.tema, navn: t.quiz.eget, ord: t.quiz.ord }; },
    vedStrek: (d) => modus.lerret.motta(d),
    vedBrudd: (brutt) => melding(brutt ? 'Mistet kontakten med quizen. Prøver igjen …' : ''),
  });
}
