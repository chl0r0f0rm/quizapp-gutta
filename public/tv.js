import { FIGUR, REAKSJONSFIGUR, wordart } from '/figurer.js';
import { lytt, sett, verdtNaa, trygg, poeng, BOKSTAV, ROLIG } from '/strom.js';
import * as lyd from '/lyd.js';
import { LAGLYDER } from '/laglyder.js';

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
    <div class="tittel">${wordart('JULEQUIZ', 'FOR GUTTA')}</div>
    <section class="bli ramme">
      <h2>Bli med på moroa</h2>
      ${a ? `<div class="qr">${a.qr}</div><div class="adr">${trygg(a.url.replace(/^https?:\/\//, ''))}</div>` : '<p>Fant ikke noe nettverk. Koble maskinen til wifi og start quizen på nytt.</p>'}
      <p>Skann koden, eller skriv adressen i nettleseren.${a?.hostet ? '' : ' Mobilen må være på samme nett.'}</p>
    </section>
    <div class="gjester"></div>
  </div>`;
}

// Tegnes for seg, så ikke hele lobbyen hopper hver gang noen kommer inn. Bare nye lag spretter fram.
function gjester() {
  const el = scene.querySelector('.gjester');
  el.classList.toggle('mange', t.tavle.length > 10);
  sett(el, t.tavle.map((s) => `
    <div class="gjest ${s.paa ? '' : 'borte'} ${hort && !hort.has(`med${s.nr}`) ? 'ny' : ''}">${FIGUR[s.figur]}${trygg(s.navn)}<small>♪ ${LAGLYDER[s.laglyd]}</small></div>`).join('')
    || '<div class="tomt">Ingen gjester ennå. Pinlig stille her.</div>');
}

const KATEGORIFIGUR = ['lutefisk', 'akevitt', 'nisse', 'rein', 'juletre', 'pinnekjott', 'gris'];
function kategori() {
  const { navn, nr, antall } = t.kategori;
  const start = [...navn].reduce((n, c) => n + c.codePointAt(0), 0);
  const fig = (i) => FIGUR[KATEGORIFIGUR[(start + i) % KATEGORIFIGUR.length]];
  return `<div class="kategori"><div class="lapp gul">Kategori ${nr} av ${antall}</div>${wordart(trygg(navn))}<div class="par">${fig(0)}${fig(2)}${fig(5)}</div></div>`;
}

function stripe() {
  const s = t.sporsmal;
  if (t.fase === 'les') return '<div class="stripe meme">Les først. Ja, dere også.</div>';
  if (t.fase === 'svar') return `<div class="stripe klar meme">Svar på mobilen! ${s.antallSvart} av ${t.tavle.length} har svart</div>`;
  const rette = s.valgt[s.fasit].length;
  if (!s.vinner) return `<div class="stripe meme">${s.antallSvart ? 'Ingen svarte riktig' : 'Ingen svarte'}</div>`;
  return `<div class="stripe meme">${rette > 1 ? `${rette} riktige, raskest: ` : ''}${trygg(s.vinner.navn)} +${s.vinner.poeng}</div>`;
}

function hvem(lag) {
  const vis = lag.slice(0, 2);
  const rest = lag.length - vis.length;
  return `<span class="hvem">${vis.map((l) => `<i>${FIGUR[l.figur]}${trygg(l.navn)}</i>`).join('')}${rest ? `<i>+${rest}</i>` : ''}</span>`;
}

function runde() {
  const s = t.sporsmal;
  const fasit = t.fase === 'fasit';
  const svar = s.alternativer.map((a, i) =>
    `<li class="farge${i} ${fasit && s.fasit === i ? 'rett' : ''}"><b>${BOKSTAV[i]}</b><span class="ord">${trygg(a)}${fasit && s.valgt[i].length ? hvem(s.valgt[i]) : ''}</span></li>`).join('');
  return `<div class="runde ${fasit ? 'fasit' : ''}">
    <div class="topp">
      <div class="lapp gul">Spørsmål ${t.nr} av ${t.antall}</div>
      <div class="lapp">${trygg(s.tema)}</div>
      ${fasit ? '' : '<div class="lapp verdt">Verdt <b></b></div>'}
      <div class="tid" ${t.frist ? '' : 'style="visibility:hidden"'}><i></i><b class="meme"></b></div>
    </div>
    <div class="sporsmal ramme ${s.tekst.length > 75 ? 'lang' : ''}"><div>
      <h1>${trygg(s.tekst)}</h1>${fasit ? `<p class="fakta">${trygg(s.fakta)}</p>` : ''}
    </div></div>
    <ul class="svarene">${svar}</ul>
    <div id="stripe"></div>
  </div>`;
}

const tall = (n) => `<em class="${n < 0 ? 'minus' : ''}">${poeng(n)}</em>`;

function tavle() {
  const slutt = t.fase === 'slutt';
  const vinnere = t.tavle.filter((s) => s.plass === 1);
  const n = t.tavle.length;
  const rader = t.tavle.map((s, i) => `
    <li class="rad ${s.sist ? 'sist' : ''}" style="--i:${i}"><b>${s.plass}.</b>${FIGUR[s.figur]}<span>${trygg(s.navn)}</span>
      ${s.sist ? `<small>${trygg(t.sistTekst)}</small>${FIGUR.kull}` : ''}${tall(s.poeng)}</li>`).join('');
  const hode = slutt && vinnere.length
    ? `<div class="vinner"><div class="midt">${FIGUR.gris}</div><div class="meme">Julens ${vinnere.length > 1 ? 'genier' : 'geni'}:<br>${vinnere.map((v) => trygg(v.navn)).join(' og ')}</div></div>`
    : '<div class="meme">Skammens tavle</div>';
  return `<div class="tavle ${slutt ? 'slutt' : ''}">${hode}<ol class="ramme ${n > 10 ? 'to' : n > (slutt ? 4 : 6) ? 'tett' : ''}">${rader}</ol></div>`;
}

function sidetavle() {
  const fasit = t.fase === 'fasit';
  const vis = t.tavle.slice(0, t.tavle.length > 9 ? 8 : 9);
  const rader = vis.map((x) => `<div class="rad ${x.svart ? 'svart' : ''} ${x.paa ? '' : 'borte'}">${FIGUR[x.figur]}<span>${trygg(x.navn)}</span>${fasit && x.fikk ? `<small>+${x.fikk}</small>` : ''}${!fasit && x.svart ? '<small>Levert</small>' : ''}${tall(x.poeng)}</div>`).join('');
  const rest = t.tavle.length - vis.length;
  return `<h2>Poeng</h2>${rader}${rest > 0 ? `<p class="flere">… og ${rest} til</p>` : ''}`;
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
  if (el && t.sporsmal) sett(el, t.fase === 'svar' && performance.now() < forstTil ? forstHtml : stripe());
}

function visReaksjon(r) {
  if (!r || r.nr === visteReaksjon) return;
  const forste = visteReaksjon === 0 && forrigeFase === '';
  visteReaksjon = r.nr;
  if (forste) return; // siden er nettopp lastet på nytt, ikke spill av gamle vitser
  if (r.type === 'forst') return visForst(r);
  const valg = REAKSJONSFIGUR[r.type];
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

// ---------- tegning ----------
function tegn() {
  if (t.lyd !== lyd.paa) {
    lyd.settLyd(t.lyd);
    if (t.lyd) lyd.musikk();
  }
  const iRunde = !!t.sporsmal;
  if (t.fase === 'lobby') { sett(scene, lobby()); gjester(); }
  else if (t.kategori) sett(scene, kategori());
  else if (iRunde) sett(scene, runde());
  else sett(scene, tavle());

  stilling.hidden = !iRunde;
  stilling.className = 'ramme';
  if (iRunde) sett(stilling, sidetavle());

  if (t.fase !== forrigeFase || t.igjenMs > maksMs) maksMs = t.igjenMs ?? 1;
  if (!t.reaksjon) reaksjon.hidden = true;
  visReaksjon(t.reaksjon);
  tegnStripe();
  lydForSvar();
  if (t.fase !== forrigeFase && forrigeFase) {
    if (t.fase === 'tavle' || t.fase === 'kategori') lyd.spill('bjeller');
    if (t.fase === 'slutt') { lyd.spill('riktig'); konfetti(320); }
  }
  forrigeFase = t.fase;
}

// Laget sin egen lyd spilles når det blir med, og hver gang det leverer et svar.
let hort = null;
function lydForSvar() {
  const naa = new Set(t.tavle.flatMap((s) => [`med${s.nr}`, ...(s.svart && t.sporsmal ? [`${t.nr}-${s.nr}`] : [])]));
  let nye = 0;
  if (hort) {
    for (const s of t.tavle) {
      const ny = !hort.has(`med${s.nr}`) || (naa.has(`${t.nr}-${s.nr}`) && !hort.has(`${t.nr}-${s.nr}`));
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
  el.querySelector('b').textContent = sek;
  const snart = sek <= 5 && t.fase === 'svar';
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
  sc.fillStyle = '#fff';
  for (const f of fnugg) {
    const y = (f.y + (ms / 1000) * f.v) % 1;
    sc.fillRect(Math.round(f.x * 192 + Math.sin(ms / 900 + f.f) * 3), Math.round(y * 110 - 2), f.s, f.s);
  }
}

// ---------- konfetti av glitter og pinnekjøtt ----------
const kc = $('konfetti');
const k = kc.getContext('2d');
let biter = [];
const GLITTER = ['#ffd500', '#39ff14', '#ff00a8', '#ffffff', '#e2001a', '#00e5ff'];
function konfetti(antall) {
  if (ROLIG.matches) return;
  kc.width = innerWidth;
  kc.height = innerHeight;
  const e = innerHeight / 100;
  for (let i = 0; i < antall; i++) {
    const venstre = i % 2 === 0;
    biter.push({
      kjott: i % 7 === 0,
      x: venstre ? 0 : kc.width, y: kc.height * 0.9,
      vx: (venstre ? 1 : -1) * (40 + Math.random() * 110) * e, vy: -(90 + Math.random() * 110) * e,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: e * (0.8 + Math.random() * 1.2), farge: GLITTER[i % GLITTER.length],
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
  vedBrudd: (b) => { $('brudd').hidden = !b; },
});
