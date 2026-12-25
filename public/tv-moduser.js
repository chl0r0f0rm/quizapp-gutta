// Storskjermen i Bløffen, Hvem i rommet og Tegn og gjett, og det som er eget for Siste lag står.
import { FIGUR } from '/figurer.js';
import { Lerret } from '/lerret.js';
import { MODUSNAVN, SPOK, avsloring, hjerter } from '/moduser.js';
import { sett, trygg } from '/strom.js';

export const lerret = new Lerret();

const og = (navn) => (navn.length > 1 ? `${navn.slice(0, -1).join(', ')} og ${navn.at(-1)}` : navn[0] ?? '');
const brikker = (lag, maks) => `${lag.slice(0, maks).map((l) => `<i>${FIGUR[l.figur]}${trygg(l.navn)}</i>`).join('')}${lag.length > maks ? `<i>+${lag.length - maks}</i>` : ''}`;
const topp = (t, ekstra = '') => `<div class="topp">
  <div class="lapp gul">${MODUSNAVN[t.modus.form]} ${t.nr} av ${t.antall}</div>${ekstra}
  <div class="tid" ${t.frist ? '' : 'style="visibility:hidden"'}><i></i><b class="meme"></b></div></div>`;
const tekst = (m, klasse = '', under = '') => `<div class="sporsmal ramme ${m.tekst.length > 75 ? 'lang' : ''} ${klasse}"><div><h1>${trygg(m.tekst)}</h1>${under}</div></div>`;

function bloff(t) {
  const m = t.modus;
  const lapp = `<div class="lapp">${trygg(m.tema)}</div>`;
  if (t.fase === 'skriv') {
    return `<div class="runde modus">${topp(t, lapp)}${tekst(m)}<div class="oppdrag ramme">${FIGUR.rev}<p>Skriv en løgn som høres sann ut.<br>Dere får poeng for hver{t lag|} som går på den.</p></div><div id="stripe"></div></div>`;
  }
  const fasit = t.fase === 'fasit';
  const plan = fasit && avsloring(m.svarene);
  const svar = m.svarene.map((x, i) => {
    if (!fasit) return `<li><span class="ord">${trygg(x.tekst)}</span></li>`;
    const hvem = x.sant ? 'Sant!' : x.av.length ? `Løgn av ${trygg(og(x.av.map((l) => l.navn)))}` : 'Gamemasters løgn';
    return `<li class="${x.sant ? 'sant' : 'logn'} ${x.valgtAv.length ? '' : 'ingen'}" style="--start:${plan.start[i].toFixed(1)}s"><span class="ord">${trygg(x.tekst)}<span class="hvem">${brikker(x.valgtAv, 3)}</span></span><small>${hvem}</small></li>`;
  }).join('');
  return `<div class="runde modus ${fasit ? 'fasit' : ''}" style="--sant:${fasit ? plan.sant.toFixed(1) : 0}s">${topp(t, lapp)}${tekst(m, '', fasit && m.fakta ? `<p class="fakta">${trygg(m.fakta)}</p>` : '')}
    <ul class="paastander ${m.svarene.length > 6 ? 'mange' : ''}">${svar}</ul><div id="stripe"></div></div>`;
}

function hvem(t) {
  const m = t.modus;
  if (t.fase === 'stem') {
    return `<div class="runde modus">${topp(t)}${tekst(m, 'stor')}<div class="kandidater">${brikker(t.tavle.toSorted((a, b) => a.nr - b.nr), 15)}</div><div id="stripe"></div></div>`;
  }
  const med = m.resultat.filter((x) => x.stemmer.length).slice(0, 6);
  const mest = med[0]?.stemmer.length ?? 1;
  const rader = med.map((x, i) => `<li class="${x.topp ? 'topp1' : ''}" style="--i:${i};--del:${x.stemmer.length / mest}">${FIGUR[x.figur]}<div><b>${trygg(x.navn)}</b><span class="soyle"><em>${x.stemmer.length}</em></span><small>${trygg(og(x.stemmer.map((l) => l.navn)))}</small></div></li>`).join('');
  return `<div class="runde modus fasit">${topp(t)}${tekst(m)}<ol class="stemmer ${med.length > 4 ? 'tett' : ''}">${rader || '<li class="tomt">Ingen stemte. Feiginger.</li>'}</ol><div id="stripe"></div></div>`;
}

function tegn(t) {
  const { tegner } = t.modus;
  if (t.fase === 'ord') {
    return `<div class="runde modus">${topp(t)}<div class="tegner ramme"><div class="stor">${FIGUR[tegner?.figur] ?? ''}</div><h1>${trygg(tegner?.navn ?? '')} skal tegne</h1><p>De andre gjetter på mobilen. Raskest gir mest.</p></div><div id="stripe"></div></div>`;
  }
  return `<div class="runde modus tegnerunde">${topp(t, '<div class="lapp" id="ordlapp"></div>')}<div class="arkrad"><div class="ark"><canvas id="lerret"></canvas></div><div id="gjettene" class="ramme"></div></div><div id="stripe"></div></div>`;
}

export const modusScene = (t) => ({ bloff, hvem, tegn })[t.modus.form](t);

// Tegningen og gjettene oppdateres for seg, så lerretet ikke lages på nytt for hvert gjett.
export function etterScene(t) {
  if (t.modus?.form !== 'tegn' || !['ord', 'tegn', 'fasit'].includes(t.fase)) return;
  if (lerret.nr !== t.runde || t.fase === 'ord') lerret.tom(t.runde);
  const el = document.getElementById('lerret');
  if (!el) return;
  lerret.fest(el);
  const m = t.modus;
  sett(document.getElementById('ordlapp'), t.fase === 'fasit' ? `Det var: ${trygg(m.ord)}` : `${trygg(m.tegner?.navn ?? '')} tegner`);
  const linje = (g) => (g.dom === 'riktig' ? `<li class="riktig">${FIGUR[g.figur]}<span><b>${trygg(g.navn)}</b> har det!</span></li>`
    : g.tekst === undefined ? `<li class="nesten">${FIGUR[g.figur]}<span><b>${trygg(g.navn)}</b> er veldig nær</span></li>`
      : `<li>${FIGUR[g.figur]}<span><b>${trygg(g.navn)}</b> ${trygg(g.tekst)}</span></li>`);
  sett(document.getElementById('gjettene'), `<ul>${m.gjett.toReversed().slice(0, 12).map(linje).join('')}</ul>${m.gjett.length ? '' : '<p>Gjettene kommer her</p>'}`);
}

export function modusStripe(t) {
  const m = t.modus;
  const n = t.tavle.length;
  const s = (x, klar = false) => `<div class="stripe meme ${klar ? 'klar' : ''}">${x}</div>`;
  if (m.form === 'bloff') {
    if (t.fase === 'skriv') return s(`Skriv på mobilen! ${m.antallLevert} av ${n} har løyet`, true);
    if (t.fase === 'velg') return s(`Hva er sant? ${m.antallLevert} av ${n} har valgt`, true);
    const fant = m.svarene.find((x) => x.sant).valgtAv;
    return `<div class="stripe meme etter">${fant.length ? `${trygg(og(fant.slice(0, 3).map((l) => l.navn)))}${fant.length > 3 ? ' med flere' : ''} fant sannheten` : 'Ingen fant sannheten. Pinlig'}</div>`;
  }
  if (m.form === 'hvem') {
    if (t.fase === 'stem') return s(`Stem på mobilen! ${m.antallLevert} av ${n} har stemt`, true);
    const vant = m.resultat.filter((x) => x.topp).map((x) => trygg(x.navn));
    return s(vant.length ? `${og(vant)}. Alle som stemte det, får 100` : 'Ingen var enige om noe som helst');
  }
  if (t.fase === 'ord') return s('Velger ord …');
  if (t.fase === 'tegn') return s(`Gjett på mobilen! ${m.antallRiktige} av ${Math.max(0, n - 1)} har det`, true);
  return s(m.antallRiktige ? `${m.antallRiktige} klarte ${trygg(`«${m.ord}»`)}` : 'Ingen skjønte tegningen');
}

// Lappen på laget i tavla på siden.
export function modusMerke(t, x) {
  const m = t.modus;
  if (m.form === 'tegn') return x.nr === m.tegner?.nr ? 'Tegner' : m.riktige?.includes(x.nr) ? 'Har det' : '';
  return x.svart ? { skriv: 'Levert', velg: 'Valgt', stem: 'Stemt' }[t.fase] ?? '' : '';
}

export const livEllerPoeng = (t, x) => (x.liv ? hjerter(x.liv, t.modus.liv) : `<span class="ute">Ute${x.ut ? ` på ${x.ut}` : ''}</span>`);

// Etter fasiten i Siste lag står: hvem mistet et liv, og hvem røk ut?
export function livslapp(t) {
  const m = t.modus;
  if (m.reddet) return { tittel: 'Reddet!', linjer: ['Alle ville røket ut samtidig. Ingen mister liv.'], bilde: SPOK };
  if (!m.tapte.length) return null;
  const ut = m.tapte.filter((x) => !x.liv);
  const mistet = m.tapte.filter((x) => x.liv);
  const nye = ut.length > 3 ? ut.slice(0, 2) : ut; // lappen har plass til fire linjer
  const linjer = [...nye.map((x) => `${trygg(x.navn)} er et spøkelse nå`), ...(ut.length > 3 ? [`… og ${ut.length - 2} spøkelser til`] : []), ...(mistet.length ? [`${mistet.length > 4 ? `${mistet.length} {lag|spillere}` : trygg(og(mistet.map((x) => x.navn)))} mistet et liv`] : [])];
  return { tittel: ut.length ? 'Røk ut!' : 'Au!', linjer, bilde: ut.length ? SPOK : hjerter(0, 1), ut: ut.length > 0 };
}
