import '/kreverrom.js';
import { rom } from '/rom.js';
import { FIGUR, FLAMME, flamme } from '/figurer.js';
import { tema, brukTema, figur, skilt, tittel } from '/tema.js';
import { tallTekst } from '/poengregel.js';
import { delbar, lagfarge, lengst, lytt, sett, smalt, verdtNaa, trygg, poeng, BOKSTAV, ROLIG } from '/strom.js';
import * as lyd from '/lyd.js';
import { SPOK, avsloring, paaRad } from '/moduser.js';
import { etterScene, lerret, livEllerPoeng, livslapp, modusMerke, modusScene, modusStripe } from '/tv-moduser.js';

const $ = (id) => document.getElementById(id);
const scene = $('scene');
const stilling = $('stilling');
const reaksjon = $('reaksjon');
let t = null; // siste tilstand fra serveren
let visteReaksjon = 0;
let reaksjonTimer;
let forrigeFase = '';
let maksMs = 1;

// ---------- skjermbildene ----------
function lobby() {
  const a = t.bli;
  return `<div class="lobby">
    <div class="tittel">${tittel(t.quiz.navn)}</div>
    <section class="bli ramme">
      <h2>Bli med på moroa</h2>
      ${a ? `<div class="qr">${a.qr}</div><div class="adr">${trygg(a.base.replace(/^https?:\/\//, ''))}<b>${trygg(rom)}</b></div>` : '<p>Fant ikke noe nettverk. Koble maskinen til wifi og start quizen på nytt.</p>'}
      <p>Skann koden, eller skriv adressen og romkoden i nettleseren.${a?.hostet ? '' : ' Mobilen må være på samme nett.'}</p>
    </section>
    <div class="gjester"></div>
  </div>`;
}

// Tegnes for seg, så ikke hele lobbyen hopper hver gang noen kommer inn. Bare nye lag spretter fram.
function gjester() {
  const el = scene.querySelector('.gjester');
  el.classList.toggle('mange', t.tavle.length > 10 && t.tavle.length <= 16);
  el.classList.toggle('fullt', t.tavle.length > 16);
  sett(el, t.tavle.map((s) => `
    <div class="gjest ${s.paa ? '' : 'borte'} ${hort && !hort.has(`med${s.nr}`) ? 'ny' : ''}">${FIGUR[s.figur]}${trygg(s.navn)}<small>♪ Lyd ${s.lydnr + 1}</small></div>`).join('')
    || '<div class="tomt">Ingen gjester ennå. Pinlig stille her.</div>');
}

function kategori() {
  const { navn, nr, antall } = t.kategori;
  const start = [...navn].reduce((n, c) => n + c.codePointAt(0), 0);
  const figurer = [...tema.figurer, 'gris'];
  const fig = (i) => figur(figurer[(start + i) % figurer.length]);
  return `<div class="kategori"><div class="lapp gul">Kategori ${nr} av ${antall}</div>${skilt(navn)}<div class="par">${fig(0)}${fig(2)}${fig(5)}</div></div>`;
}

// ---------- Jeopardy ----------
// Lange ord får mindre skrift, så kategorien holder seg innenfor kolonnen sin.
function brett() {
  const { brett: kolonner, velger } = t.jeopardy;
  const bredde = 112 / kolonner.length; // omtrent, i samme mål som --u
  const storrelse = (navn) => Math.max(1.5, Math.min(3.4, bredde / (Math.max(...delbar(navn).split(/[ \u00AD]/).map((o) => o.length)) * 0.72)));
  const hoder = kolonner.map((k) => `<div class="hode"><span style="font-size:calc(var(--u) * ${storrelse(k.navn).toFixed(2)})">${trygg(delbar(k.navn))}</span></div>`).join('');
  const ruter = kolonner[0].ruter.map((_, r) => kolonner.map((k) => `<div class="rute ${k.ruter[r] ? '' : 'tatt'}">${k.ruter[r] ?? ''}</div>`).join('')).join('');
  return `<div class="brett"><div class="ramme" style="--kolonner:${kolonner.length}">${hoder}${ruter}</div>
    <div class="stripe meme">${velger ? `${trygg(velger.navn)} velger på mobilen` : 'Hvem velger?'}</div></div>`;
}

// ---------- Bondesjakk ----------
function sjakk() {
  const { ruter, velger, linje, ferdig, side, rad } = t.jeopardy;
  const del = side > 3 ? smalt : delbar;
  const celler = ruter.map((r, i) => (r.eier
    ? `<div class="celle eid ${linje?.includes(i) ? 'vinn' : ''}" style="--lag:${lagfarge(r.eier.nr)}">${FIGUR[r.eier.figur]}<span>${trygg(r.eier.navn)}</span></div>`
    : `<div class="celle ${ferdig ? 'over' : ''}"><span style="--l:${lengst(del(r.navn))}">${trygg(del(r.navn))}</span></div>`)).join('');
  const vinner = linje && ruter[linje[0]].eier;
  const tekst = vinner ? `${paaRad(rad)}! ${trygg(vinner.navn)} vant` : ferdig ? 'Brettet er fullt. Flest ruter vinner' : velger ? `${trygg(velger.navn)} velger rute på mobilen` : 'Hvem velger?';
  return `<div class="sjakk"><div class="ramme" style="--side:${side}">${celler}</div>${vinner ? '<div class="sjakkord meme">Bondesjakk!</div>' : ''}<div class="stripe meme">${tekst}</div></div>`;
}

function sjakkStripe(s) {
  const siste = s.bommet.at(-1);
  const velger = t.jeopardy.velger;
  switch (t.fase) {
    case 'les': return `<div class="stripe meme">${velger ? `${trygg(velger.navn)} svarer først` : 'Buzzeren åpner straks'}</div>`;
    case 'buzz': return `<div class="stripe klar meme">${siste ? `Feil av ${trygg(siste.navn)}. Hvem stjeler ruta?` : 'Trykk på buzzeren!'}</div>`;
    case 'prov': return `<div class="stripe meme">${trygg(s.svarer?.navn ?? '')} ${s.bommet.length ? 'prøver å stjele ruta' : 'svarer'}</div>`;
    case 'dom': return '<div class="stripe meme">Gamemaster dømmer …</div>';
    default: return `<div class="stripe meme">${s.vinner ? `${trygg(s.vinner.navn)} tar ruta` : 'Ruta er fortsatt ledig'}</div>`;
  }
}

function jeopardyStripe(s) {
  if (t.jeopardy.form === 'bondesjakk') return sjakkStripe(s);
  const siste = s.bommet.at(-1);
  switch (t.fase) {
    case 'les': // spørsmålet kommer ord for ord
    case 'buzz': return `<div class="stripe klar meme">${siste ? `Feil av ${trygg(siste.navn)}. Hvem tar den?` : 'Trykk på buzzeren!'}</div>`;
    case 'prov': return `<div class="stripe meme">${trygg(s.svarer?.navn ?? '')} svarer${s.ord.vist < s.ord.antall ? '. Spørsmålet venter' : ''}</div>`;
    case 'dom': return '<div class="stripe meme">Gamemaster dømmer …</div>';
    default: return `<div class="stripe meme">${s.vinner ? `${trygg(s.vinner.navn)} +${s.vinner.poeng}` : s.bommet.length ? 'Ingen klarte den' : 'Ingen turte'}</div>`;
  }
}

// Når lagene skriver selv, står det her hvem som svarer, hva de skrev, og til slutt fasiten.
function skrevet(s) {
  if (t.fase === 'fasit') return `<div class="skrevet rett"><small>Riktig svar</small>${trygg(s.fasitTekst)}</div>`;
  if (s.svarer) return `<div class="skrevet">${FIGUR[s.svarer.figur]}<span><small>${trygg(s.svarer.navn)} ${t.fase === 'dom' ? 'svarte' : 'skriver'}</small>${t.fase === 'dom' ? `«${trygg(s.skrevet)}»` : '…'}</span></div>`;
  const feil = s.bommet.map((b) => `<li>${trygg(b.navn)}: ${b.svar ? `«${trygg(b.svar)}»` : 'ikke noe svar'}</li>`).slice(-3).join('');
  return `<div class="skrevet tom">${feil ? `<ul>${feil}</ul>` : 'Ingen alternativer. Her må dere kunne det.'}</div>`;
}

function stripe() {
  const s = t.sporsmal;
  if (t.jeopardy) return jeopardyStripe(s);
  const spok = t.modus?.spok?.at(-1);
  if (spok && t.fase !== 'fasit') return `<div class="stripe meme">${trygg(spok.fra)} spøker hos ${trygg(spok.paa)}!</div>`;
  if (t.fase === 'les') return '<div class="stripe meme">Les først. Ja, dere også.</div>';
  if (t.fase === 'svar') return `<div class="stripe klar meme">${s.slider ? 'Dra i slideren!' : 'Svar på mobilen!'} ${s.antallSvart} av ${t.modus?.igjen ?? t.tavle.length} har svart</div>`;
  if (!s.vinner) return `<div class="stripe meme">${!s.antallSvart ? 'Ingen svarte' : s.slider ? 'Ingen var i nærheten' : 'Ingen svarte riktig'}</div>`;
  if (s.slider) return `<div class="stripe meme">Nærmest: ${trygg(s.vinner.navn)} +${s.vinner.poeng}</div>`;
  const rette = s.valgt[s.fasit].length;
  return `<div class="stripe meme">${rette > 1 ? `${rette} riktige, raskest: ` : ''}${trygg(s.vinner.navn)} +${s.vinner.poeng}</div>`;
}

function hvem(lag) {
  const vis = lag.slice(0, 2);
  const rest = lag.length - vis.length;
  return `<span class="hvem">${vis.map((l) => `<i>${FIGUR[l.figur]}${trygg(l.navn)}</i>`).join('')}${rest ? `<i>+${rest}</i>` : ''}</span>`;
}

// Skalaen på slider-spørsmål. Etterpå vises riktig tall over streken og lagene under, de nærmeste først.
function skala(s) {
  const { min, maks, enhet } = s.slider;
  const x = (v) => (v - min) / (maks - min);
  const BREDDE = 0.24; // en lapp med navn tar omtrent så mye av skalaen
  const rader = [[], [], []];
  const lapper = (s.gjettet ?? []).map((g) => {
    const fra = x(g.valg) * (1 - BREDDE);
    const rad = rader.findIndex((r) => r.every((f) => Math.abs(f - fra) >= BREDDE));
    const strek = `<i class="merke" style="left:${x(g.valg) * 100}%"></i>`;
    if (rad < 0) return strek; // ikke plass til navnet
    rader[rad].push(fra);
    return `${strek}<span class="gjett" style="left:${fra * 100}%;--rad:${rad}">${FIGUR[g.figur]}<span>${trygg(g.navn)}<b>${tallTekst(g.valg)}</b></span></span>`;
  }).join('');
  const fasit = s.gjettet ? `<i class="merke rett" style="left:${x(s.fasit) * 100}%"></i><strong class="tallfasit" style="left:${x(s.fasit) * 100}%;transform:translateX(-${x(s.fasit) * 100}%)">${trygg(tallTekst(s.fasit, enhet))}</strong>` : '<b class="knott"></b>';
  return `<div class="skala ramme"><div class="bane">${fasit}${lapper}</div><div class="ender"><span>${trygg(tallTekst(min, enhet))}</span><span>${trygg(tallTekst(maks, enhet))}</span></div></div>`;
}

// Jeopardy viser spørsmålet ord for ord. Alle ordene ligger der hele tida, så teksten ikke flytter på seg mens den kommer.
const ordvis = () => !!t.jeopardy && t.jeopardy.form !== 'bondesjakk' && !!t.sporsmal && t.fase !== 'fasit';
const enkeltord = (tekst) => tekst.trim().split(/\s+/).map((o) => `<span class="o">${trygg(o)}</span>`).join(' ');
// Så mange ord er vist. Mens spørsmålet kommer, telles det ut fra tida som er igjen, likt som på serveren.
function visOrd() {
  if (!t || !ordvis()) return;
  const { vist, antall, ms } = t.sporsmal.ord;
  const n = t.fase === 'les' ? Math.min(antall, Math.max(vist, antall - Math.ceil((t.frist - performance.now()) / ms))) : vist;
  const stopp = n < antall && t.fase !== 'les'; // noen svarer, så resten venter
  scene.querySelectorAll('.o').forEach((el, i) => { el.classList.toggle('skjult', i >= n); el.classList.toggle('siste', stopp && i === n - 1); });
  scene.querySelector('.svarene')?.classList.toggle('venter', n < antall); // svarene kommer når hele spørsmålet er vist
  scene.querySelector('.tid')?.classList.toggle('skjult', t.fase === 'les');
}
setInterval(() => { if (t?.fase === 'les') visOrd(); }, 40);

function runde() {
  const s = t.sporsmal;
  const fasit = t.fase === 'fasit';
  const svar = s.alternativer.map((a, i) =>
    `<li class="farge${i} ${fasit && s.fasit === i ? 'rett' : ''} ${!fasit && s.feilValg?.includes(i) ? 'bom' : ''}"><b>${BOKSTAV[i]}</b><span class="ord">${trygg(a)}${fasit && s.valgt[i].length ? hvem(s.valgt[i]) : ''}</span></li>`).join('');
  return `<div class="runde ${fasit ? 'fasit' : ''}">
    <div class="topp">
      <div class="lapp gul">${t.jeopardy?.form === 'bondesjakk' ? 'Bondesjakk' : s.verdi ? `${s.verdi} poeng` : t.modus ? `Spørsmål ${t.nr}, ${t.modus.igjen} {lag|${t.modus.igjen === 1 ? 'spiller' : 'spillere'}} igjen` : `Spørsmål ${t.nr} av ${t.antall}`}</div>
      <div class="lapp">${trygg(s.tema)}</div>
      ${fasit || s.verdi ? '' : `<div class="lapp verdt">${s.slider ? 'Inntil' : 'Verdt'} <b></b></div>`}
      <div class="tid" ${t.frist ? '' : 'style="visibility:hidden"'}><i></i><b class="meme"></b></div>
    </div>
    <div class="sporsmal ramme ${s.tekst.length > 75 ? 'lang' : ''}"><div>
      <h1>${ordvis() ? enkeltord(s.tekst) : trygg(s.tekst)}</h1>${fasit ? `<p class="fakta">${trygg(s.fakta)}</p>` : ''}
    </div></div>
    ${s.slider ? skala(s) : t.jeopardy?.skriv ? skrevet(s) : `<ul class="svarene">${svar}</ul>`}
    <div id="stripe"></div>
  </div>`;
}

const tall = (n) => `<em class="${n < 0 ? 'minus' : ''}">${poeng(n)}</em>`;

function tavle() {
  const slutt = t.fase === 'slutt';
  const vinnere = t.tavle.filter((s) => s.plass === 1);
  const n = t.tavle.length;
  const mange = n > 16; // da går plassene nedover i tre eller fire kolonner
  const kolonner = n > 30 ? 4 : 3;
  const rader = t.tavle.map((s, i) => `
    <li class="rad ${s.sist ? 'sist' : ''}" style="--i:${(i * Math.min(1, 16 / n)).toFixed(2)}"><b>${s.plass}.</b>${FIGUR[s.figur]}<span>${trygg(s.navn)}</span>
      ${s.sist && !mange ? `<small>${trygg(t.sistTekst)}</small><span class="sistfigur">${FIGUR[tema.reaksjon.sist]}</span>` : ''}${overlev() ? livEllerPoeng(t, s) : tall(s.poeng)}</li>`).join('');
  const hode = slutt && vinnere.length
    ? `<div class="vinner"><div class="midt">${figur('gris')}</div><div class="meme">${tema.vinner[vinnere.length > 1 ? 1 : 0]}:<br>${vinnere.length > 3 ? `${vinnere.length} {lag|spillere} deler seieren` : vinnere.map((v) => trygg(v.navn)).join(' og ')}</div></div>`
    : `<div class="meme">${tema.tavle}</div>`;
  return `<div class="tavle ${slutt ? 'slutt' : ''}">${hode}<ol class="ramme ${mange ? 'mange' : n > 10 ? 'to' : n > (slutt ? 4 : 6) ? 'tett' : ''}" style="--kolonner:${kolonner};--rader:${Math.ceil(n / kolonner)}">${rader}</ol></div>`;
}

const overlev = () => t.modus?.form === 'overlev';

function sidetavle() {
  const fasit = t.fase === 'fasit';
  const merke = (x) => {
    if (overlev()) return fasit ? '' : t.modus.spok.some((p) => p.paaNr === x.nr) ? 'Plages' : x.svart ? 'Levert' : '';
    if (fasit) return x.fikk ? `${x.fikk > 0 ? '+' : ''}${poeng(x.fikk)}` : '';
    if (t.modus) return modusMerke(t, x);
    if (!t.jeopardy) return x.svart ? 'Levert' : '';
    return x.svarer ? 'Svarer' : x.svart ? 'Feil' : t.fase === 'brett' && x.velger ? 'Velger' : '';
  };
  const vis = t.tavle.slice(0, t.tavle.length > 10 ? 9 : 10);
  const rader = vis.map((x) => `<div class="rad ${x.svarer || (t.jeopardy ? t.fase === 'brett' && x.velger : x.svart && !t.modus?.tapte?.some((y) => y.nr === x.nr)) ? 'svart' : ''} ${x.paa ? '' : 'borte'} ${x.liv === 0 ? 'dod' : ''}">${x.liv === 0 ? SPOK : FIGUR[x.figur]}<span>${trygg(x.navn)}</span>${x.rekke >= t.rekkeregel.fra ? flamme(x.rekke, t.rekkeregel.fra) : ''}${merke(x) ? `<small class="${t.jeopardy && (fasit ? x.fikk < 0 : x.svart) ? 'bom' : ''}">${merke(x)}</small>` : ''}${overlev() ? livEllerPoeng(t, x) : tall(x.poeng)}</div>`).join('');
  const rest = t.tavle.length - vis.length;
  const alle = t.tavle.length;
  return `<h2>${overlev() ? 'Liv igjen' : 'Poeng'}<small>${alle} {lag|${alle === 1 ? 'spiller' : 'spillere'}} er med</small></h2>${rader}${rest > 0 ? `<p class="flere">+${rest}</p>` : ''}`;
}

// ---------- reaksjoner ----------
const VARER = { feil: 3400, riktig: 3400, ingen: 3400 };

// Første svar: en stripe nederst i noen sekunder, uten å dekke spørsmålet for de andre.
let forstTil = 0;
let forstHtml = '';
function visForst(r) {
  forstHtml = `<div class="stripe forst meme">${trygg(r.bunn)}: ${trygg(r.topp)}</div>`;
  forstTil = performance.now() + 2600;
  setTimeout(tegnStripe, 2650);
}
function tegnStripe() {
  const el = $('stripe');
  if (el && t.modus && !t.sporsmal) sett(el, modusStripe(t));
  else if (el && t.sporsmal) sett(el, ['svar', 'prov'].includes(t.fase) && performance.now() < forstTil ? forstHtml : stripe());
}

function visReaksjon(r) {
  if (!r || r.nr === visteReaksjon) return;
  const forste = visteReaksjon === 0 && forrigeFase === '';
  visteReaksjon = r.nr;
  if (forste) return; // siden er nettopp lastet på nytt, ikke spill av gamle vitser
  if (r.type === 'forst') return visForst(r);
  const valg = tema.reaksjon[r.type];
  reaksjon.className = r.type;
  reaksjon.innerHTML = `<div class="straaler"></div>
    <div class="meme ${r.topp.length > 18 ? 'lang' : ''}">${trygg(r.topp)}</div>
    <div class="midt">${FIGUR[valg[Math.floor(Math.random() * valg.length)]]}</div>
    <div class="meme bunn ${r.bunn.length > 30 ? 'lang' : ''}">${trygg(r.bunn)}</div>`;
  reaksjon.hidden = false;
  clearTimeout(reaksjonTimer);
  reaksjonTimer = setTimeout(() => { reaksjon.hidden = true; }, VARER[r.type]);
  setTimeout(() => lyd.spill(r.type), 700);
  if (r.type === 'riktig') konfetti(160);
}

// ---------- streak ----------
// Etter reaksjonen på fasiten: lag som kom på fyr, som brenner videre, eller som mistet rekka.
let fyrTimer = 0;
function visLiv(runde) {
  const lapp = t.fase === 'fasit' && t.runde === runde && t.modus && livslapp(t);
  if (!lapp) return;
  const el = $('fyr');
  el.className = 'liv';
  sett(el, `${lapp.bilde}<div><strong class="meme">${lapp.tittel}</strong>${lapp.linjer.slice(0, 4).map((l) => `<span>${l}</span>`).join('')}</div>`);
  el.hidden = false;
  lyd.spill(lapp.ut ? 'ingen' : 'feil');
  clearTimeout(fyrTimer);
  fyrTimer = setTimeout(() => { el.hidden = true; }, 4500);
}
function visFyr(runde) {
  const el = $('fyr');
  if (overlev()) return visLiv(runde);
  if (t.fase !== 'fasit' || t.runde !== runde || t.jeopardy || t.modus) return;
  const fra = t.rekkeregel.fra;
  const nye = t.tavle.filter((x) => x.rekke === fra && x.fikk > 0);
  const brenner = t.tavle.filter((x) => x.bonus && x.rekke > fra);
  const slukket = t.tavle.filter((x) => x.brutt);
  if (!nye.length && !brenner.length && !slukket.length) return;
  const linjer = [
    ...nye.map((x) => `${trygg(x.navn)} har ${fra} riktige på rad, +${x.bonus}`),
    ...brenner.map((x) => `${trygg(x.navn)}: ${x.rekke} på rad, +${x.bonus}`),
    ...slukket.map((x) => `${trygg(x.navn)} mistet rekka på ${x.brutt}`),
  ];
  const vis = linjer.slice(0, 4);
  if (linjer.length > 4) vis[3] = `… og ${linjer.length - 3} til`;
  const bare = !nye.length && !brenner.length;
  el.className = bare ? 'slukket' : '';
  sett(el, `${FLAMME}<div><strong class="meme">${nye.length ? 'På fyr!' : brenner.length ? 'Det brenner!' : 'Slukket!'}</strong>${vis.map((l) => `<span>${l}</span>`).join('')}</div>`);
  el.hidden = false;
  if (!bare) lyd.spill('bjeller');
  if (nye.length) konfetti(80);
  clearTimeout(fyrTimer);
  fyrTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

// ---------- tegning ----------
function tegn() {
  if (brukTema(t.quiz, '', ' – storskjerm')) tegnSno(performance.now());
  if (t.lyd !== lyd.paa) {
    lyd.settLyd(t.lyd);
    if (t.lyd) lyd.musikk();
  }
  const iModus = !!t.modus && !t.sporsmal && t.fase !== 'slutt';
  const iRunde = !!t.sporsmal || iModus;
  if (t.fase === 'lobby') { sett(scene, lobby()); gjester(); }
  else if (t.kategori) sett(scene, kategori());
  else if (iModus) sett(scene, modusScene(t));
  else if (iRunde) { sett(scene, runde()); visOrd(); }
  else if (t.fase === 'brett') sett(scene, t.jeopardy.form === 'bondesjakk' ? sjakk() : brett());
  else sett(scene, tavle());

  const medPoeng = iRunde || t.fase === 'brett';
  stilling.hidden = !medPoeng;
  stilling.className = 'ramme';
  if (medPoeng) sett(stilling, sidetavle());
  // I Bløffen må poengene vente til sannheten er vist.
  const bloffet = iModus && t.modus.form === 'bloff' && t.fase === 'fasit';
  if (bloffet) stilling.style.setProperty('--sant', `${avsloring(t.modus.svarene).sant}s`);
  stilling.classList.toggle('venter', bloffet);
  etterScene(t);

  if (t.fase !== forrigeFase || t.igjenMs > maksMs) maksMs = t.igjenMs ?? 1;
  if (!t.reaksjon) reaksjon.hidden = true;
  if (t.fase !== 'fasit') $('fyr').hidden = true;
  visReaksjon(t.reaksjon);
  tegnStripe();
  lydForSvar();
  if (t.fase !== forrigeFase && forrigeFase) {
    if (['tavle', 'kategori', 'brett', 'skriv', 'velg', 'stem', 'ord', 'tegn'].includes(t.fase)) lyd.spill('bjeller');
    const videre = t.fase === 'les' && ['prov', 'dom'].includes(forrigeFase) && t.sporsmal.bommet?.length; // spørsmålet fortsetter
    if ((t.fase === 'buzz' && forrigeFase !== 'les') || videre) lyd.spill('feil'); // noen bommet, og de andre får prøve
    if (t.fase === 'slutt') { lyd.spill('riktig'); konfetti(320); }
    if (t.fase === 'fasit' && iModus) modusLyd();
    else if (t.fase === 'fasit') setTimeout(visFyr, VARER.riktig + 300, t.runde);
    if (t.fase === 'brett' && t.jeopardy?.linje) { lyd.spill('riktig'); konfetti(320); } // noen vant i Bondesjakk
  }
  forrigeFase = t.fase;
}

// Nytt resultat i Bløffen, Hvem i rommet og Tegn og gjett: lyden kommer når svaret er å se.
function modusLyd() {
  const m = t.modus;
  const { runde } = t;
  const bra = m.form === 'bloff' ? m.svarene.some((x) => x.sant && x.valgtAv.length) : m.form === 'hvem' ? m.resultat.some((x) => x.topp) : m.antallRiktige > 0;
  setTimeout(() => {
    if (t.fase !== 'fasit' || t.runde !== runde) return;
    lyd.spill(bra ? 'riktig' : 'ingen');
    if (bra) konfetti(120);
  }, m.form === 'bloff' ? avsloring(m.svarene).sant * 1000 : 500);
}

// Laget sin egen lyd spilles når det blir med, og hver gang det leverer et svar.
let hort = null;
function lydForSvar() {
  const nr = t.modus ? `${t.runde}${t.sporsmal ? '' : t.fase}` : t.runde; // i Bløffen leverer lagene to ganger i hver runde
  const naa = new Set(t.tavle.flatMap((s) => [`med${s.nr}`, ...((s.svart || s.svarer) && (t.sporsmal || t.modus) ? [`${nr}-${s.nr}`] : [])]));
  let nye = 0;
  if (hort) {
    for (const s of t.tavle) {
      const ny = !hort.has(`med${s.nr}`) || (naa.has(`${nr}-${s.nr}`) && !hort.has(`${nr}-${s.nr}`));
      if (ny) setTimeout(() => lyd.spill('lag', s.laglyd), nye++ * 250);
    }
  }
  hort = naa;
}

let sisteSekund = 0;
setInterval(() => {
  const verdt = scene.querySelector('.verdt b');
  if (verdt && t?.sporsmal) verdt.textContent = verdtNaa(t);
  const el = scene.querySelector('.tid');
  if (!el || !t?.frist) return;
  const igjen = Math.max(0, t.frist - performance.now());
  const sek = Math.ceil(igjen / 1000);
  el.querySelector('i').style.transform = `scaleX(${Math.min(1, igjen / maksMs)})`;
  el.querySelector('b').textContent = t.fase === 'fasit' ? `Neste om ${sek}` : sek; // når quizen går av seg selv
  const snart = sek <= 5 && ['svar', 'buzz', 'prov', 'skriv', 'velg', 'stem', 'tegn'].includes(t.fase);
  el.classList.toggle('snart', snart);
  if (snart && sek !== sisteSekund && igjen > 0) lyd.spill('tikk');
  sisteSekund = sek;
}, 100);

// ---------- ett klikk gir fullskjerm og lov til å spille lyd ----------
addEventListener('click', () => {
  $('klikk').hidden = true;
  lyd.vekk();
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
});

// ---------- snø i lav oppløsning ----------
const sno = $('sno');
const sc = sno.getContext('2d');
const fnugg = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.09, s: Math.random() < 0.25 ? 2 : 1, f: Math.random() * 6 }));
function tegnSno(ms) {
  if (sno.width !== 192) { sno.width = 192; sno.height = 108; }
  sc.clearRect(0, 0, 192, 108);
  if (!tema.sno) return;
  sc.fillStyle = tema.sno;
  for (const f of fnugg) {
    const y = (f.y + (ms / 1000) * f.v) % 1;
    sc.fillRect(Math.round(f.x * 192 + Math.sin(ms / 900 + f.f) * 3), Math.round(y * 110 - 2), f.s, f.s);
  }
}

// ---------- konfetti av glitter og pinnekjøtt ----------
const kc = $('konfetti');
const k = kc.getContext('2d');
let biter = [];
function konfetti(antall) {
  if (ROLIG.matches) return;
  if (tema.rolig) antall /= 4;
  kc.width = innerWidth;
  kc.height = innerHeight;
  const e = innerHeight / 100;
  for (let i = 0; i < antall; i++) {
    const venstre = i % 2 === 0;
    biter.push({
      kjott: i % 7 === 0 && tema.figurer.includes('pinnekjott'),
      x: venstre ? 0 : kc.width, y: kc.height * 0.9,
      vx: (venstre ? 1 : -1) * (40 + Math.random() * 110) * e, vy: -(90 + Math.random() * 110) * e,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: e * (0.8 + Math.random() * 1.2), farge: tema.glitter[i % tema.glitter.length],
    });
  }
}
function tegnBit(b, ms) {
  k.save();
  k.translate(b.x, b.y);
  k.rotate(b.r);
  if (b.kjott) {
    k.scale(b.s / 2.2, b.s / 2.2);
    k.lineWidth = 1;
    k.strokeStyle = '#111';
    k.fillStyle = '#fff5dc';
    k.beginPath(); k.roundRect(4, -1.4, 12, 2.8, 1.4); k.arc(16, -1.4, 1.9, 0, 7); k.arc(16, 1.4, 1.9, 0, 7); k.fill(); k.stroke();
    k.fillStyle = '#a33a1e';
    k.beginPath(); k.ellipse(0, 0, 7, 4.8, 0, 0, 7); k.fill(); k.stroke();
    k.fillStyle = '#f3c9a0';
    k.beginPath(); k.ellipse(-1, 0, 4.6, 2.6, 0, 0, 7); k.fill();
  } else {
    k.fillStyle = b.farge;
    k.globalAlpha = 0.55 + 0.45 * Math.sin(ms / 60 + b.r * 5);
    k.scale(1, Math.cos(ms / 120 + b.r));
    k.fillRect(-b.s, -b.s, b.s * 2, b.s * 2);
  }
  k.restore();
}

let sist = 0;
let sistSno = 0;
function bilde(ms) {
  const dt = Math.min(0.05, (ms - sist) / 1000);
  sist = ms;
  if (ms - sistSno > 90) { tegnSno(ms); sistSno = ms; } // hakkete med vilje
  if (biter.length) {
    const g = kc.height * 1.6;
    k.clearRect(0, 0, kc.width, kc.height);
    biter = biter.filter((b) => b.y < kc.height * 1.1);
    for (const b of biter) {
      b.vy += g * dt;
      b.vx *= 1 - 0.9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
      tegnBit(b, ms);
    }
    if (!biter.length) k.clearRect(0, 0, kc.width, kc.height);
  }
  if (!ROLIG.matches) requestAnimationFrame(bilde);
}
tegnSno(0);
if (!ROLIG.matches) requestAnimationFrame(bilde);
ROLIG.addEventListener('change', () => { if (!ROLIG.matches) requestAnimationFrame(bilde); else { biter = []; k.clearRect(0, 0, kc.width, kc.height); } });

// ---------- oppstart ----------
lytt('/api/strom', {
  vedTilstand: (ny) => { t = ny; tegn(); },
  vedStrek: (d) => lerret.motta(d),
  vedBrudd: (b) => { $('brudd').hidden = !b; },
});
