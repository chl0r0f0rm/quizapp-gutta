import { FIGUR } from '/figurer.js';
import { LAGLYDER } from '/laglyder.js';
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
  const rette = s?.valgt?.[s.fasit].length ?? 0;
  return {
    lobby: t.tavle.length ? `${t.tavle.length} lag er klare` : 'Venter på lagene',
    kategori: 'Viser kategoriplakaten',
    les: 'Alle leser, svarknappene er låst',
    svar: `${s?.antallSvart} av ${t.tavle.length} lag har svart`,
    fasit: `${rette} av ${t.tavle.length} svarte riktig`,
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
    return `${status}<h2 style="margin-top:1rem">Slik kommer dere i gang</h2>
      <div class="lenker"><div class="qr">${a?.qr ?? ''}</div><dl>
        <div><dt>1. Storskjermen</dt><dd><small>Trykk «Åpne storskjermen», dra vinduet over på TV-en og klikk i det én gang.${a ? ` Har TV-en egen nettleser, skriv <strong>${kort(a.url)}/tv</strong>.` : ''}</small></dd></div>
        <div><dt>2. Lagene</dt><dd>${a ? `<strong>${kort(a.url)}</strong>` : 'Fant ikke noe nettverk. Koble til wifi og start quizen på nytt.'}<small>Ett lag per mobil. De skanner koden på TV-en.${a?.hostet ? '' : ' Mobilene må være på samme nett som denne maskinen.'}</small></dd></div>
        ${info.adresser.length > 1 ? `<div><dt><label for="adr">Virker ikke koden? Prøv en annen adresse</label></dt><dd><select id="adr">${valg}</select></dd></div>` : ''}
        <div><dt>3. Velg antall nede til høyre og start</dt><dd><small>Kategoriene trekkes tilfeldig blant ${info.kategorier.length}, og forrige rundes kategorier kommer sist i køen.</small></dd></div>
      </dl></div>`;
  }
  const runde = `<p class="hvor">Kategoriene i runden: ${t.kategorier.map(trygg).join(', ')}</p>`;
  if (t.kategori) return `${status}<p class="hvor">Kategori ${t.kategori.nr} av ${t.kategori.antall}</p><p class="tekst">${trygg(t.kategori.navn)}</p>${runde}`;
  if (!t.sporsmal) return `${status}<p class="hvor">Etter spørsmål ${t.nr} av ${t.antall}</p>${runde}`;
  const s = t.sporsmal;
  const svar = s.alternativer.map((a, i) => `<li class="${i === s.fasit ? 'rett' : ''}"><b>${BOKSTAV[i]}</b>${trygg(a)}</li>`).join('');
  return `${status}<p class="hvor">Spørsmål ${t.nr} av ${t.antall} · ${trygg(s.tema)}${t.fase === 'fasit' ? '' : ' · verdt <strong class="verdt"></strong> poeng nå'}</p>
    <p class="tekst">${trygg(s.tekst)}</p><ul class="svarliste">${svar}</ul>
    <p class="fakta"><strong>Til opplesning etterpå</strong>${trygg(s.fakta)}</p>`;
}

const aapne = new Set(); // lag der gamemasteren har brettet ut alle svarene

const svartekst = (h) => (h.valg === null ? 'Svarte ikke' : `${BOKSTAV[h.valg]}: ${trygg(h.svar)}`);
const fortegn = (n) => (n > 0 ? `+${n}` : poeng(n));
const sek = (n) => `${String(n.toFixed(1)).replace('.', ',')} s`;

function lagrad(s) {
  const n = trygg(s.navn);
  const alle = t.historikk[s.nr] ?? [];
  const her = t.svarNaa?.[s.nr] ?? alle.find((h) => h.nr === t.nr);
  let naa = '';
  if (t.fase !== 'lobby' && t.nr && t.fase !== 'kategori') {
    if (her && her.valg !== null) naa = `<div class="svar ${her.riktig ? 'ja' : 'nei'}"><b>${her.riktig ? '✓ Riktig' : '✗ Feil'}</b> ${svartekst(her)} <small>${sek(her.sek)}, ${fortegn(her.poeng)} p</small></div>`;
    else naa = `<div class="svar tom">${!s.paa ? 'Frakoblet' : t.fase === 'les' || t.fase === 'svar' ? 'Har ikke svart ennå' : 'Svarte ikke'}</div>`;
  } else if (!s.paa) naa = '<div class="svar tom">Frakoblet</div>';
  const rette = alle.filter((h) => h.riktig).length;
  const tidligere = alle.length ? `<details data-lag="${s.nr}" ${aapne.has(s.nr) ? 'open' : ''}><summary>Alle svar: ${rette} ${rette === 1 ? 'riktig' : 'riktige'}, ${alle.length - rette} feil</summary><ol>${alle.toReversed().map((h) => `<li class="${h.riktig ? 'ja' : 'nei'}"><span>Spm. ${h.nr}</span><span>${h.riktig ? '✓' : '✗'} ${svartekst(h)}</span><span>${fortegn(h.poeng)}</span></li>`).join('')}</ol></details>` : '';
  return `<li class="${s.paa ? '' : 'borte'}">
    <div class="linje">${FIGUR[s.figur]}<span class="navn">${n}<small>♪ ${LAGLYDER[s.laglyd]}</small></span>
      ${t.fase === 'lobby' ? '' : `<button data-poeng="-50" data-nr="${s.nr}" aria-label="Trekk 50 poeng fra ${n}">−50</button><em>${poeng(s.poeng)}</em><button data-poeng="50" data-nr="${s.nr}" aria-label="Gi ${n} 50 poeng">+50</button>`}
      <button class="ut" data-fjern="${s.nr}" aria-label="Kast ut ${n}" title="Kast ut">×</button></div>
    ${naa}${tidligere}</li>`;
}

function folk() {
  const hva = t.fase === 'lobby' || !t.nr ? '' : `<p class="hjelp">Svar på spørsmål ${t.nr} og poeng totalt:</p>`;
  return `<h2>Lag (${t.tavle.length})</h2>${hva}${t.tavle.length ? `<ul class="spillere">${t.tavle.map(lagrad).join('')}</ul>` : '<p>Ingen ennå. Pinlig stille her.</p>'}
    <p class="hjelp"><kbd>Mellomrom</kbd> går videre. <kbd>M</kbd> slår lyden på TV-en av og på.</p>`;
}

const KNAPP = { lobby: 'Start quizen', svar: 'Vis fasit nå', fasit: 'Neste spørsmål', tavle: 'Neste kategori', slutt: 'Ny runde' };

function tegn() {
  sett($('naa'), naa());
  const rullet = $('folk').scrollTop;
  if (sett($('folk'), folk()) && rullet) $('folk').scrollTo(0, rullet);
  $('videre').textContent = t.fase === 'fasit' && t.nr >= t.antall ? 'Se hvem som vant' : KNAPP[t.fase] ?? 'Vent litt …';
  $('videre').disabled = !KNAPP[t.fase] || (t.fase === 'lobby' && !t.tavle.length);
  $('valgene').hidden = t.fase !== 'lobby';
  $('avbryt').hidden = t.fase === 'lobby';
  $('lyd').textContent = `Lyd og musikk på TV: ${t.lyd ? 'på' : 'av'}`;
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
  if (t.fase === 'lobby') gm('start', { antall: Number($('antall').value), kategorier: Number($('kategorier').value) });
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
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('button, select, input, summary')) return;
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
  const valgliste = (tall, vanlig) => tall.map((n) => `<option ${n === vanlig ? 'selected' : ''}>${n}</option>`).join('');
  const minst = Math.min(...info.kategorier.map((k) => k.antall));
  $('kategorier').innerHTML = valgliste([2, 3, 4, 5, 6, 8, 10].filter((n) => n <= info.kategorier.length), 4);
  // Bare antall som alle kategorier har nok spørsmål til.
  const fyllAntall = () => {
    const valgt = Number($('antall').value) || 20;
    const mulig = [10, 20, 30, 40, 50].filter((n) => Math.ceil(n / Number($('kategorier').value)) <= minst);
    $('antall').innerHTML = valgliste(mulig, mulig.includes(valgt) ? valgt : mulig.at(-1));
  };
  fyllAntall();
  $('kategorier').addEventListener('change', fyllAntall);
  lytt(`/api/strom?rolle=gm&kode=${encodeURIComponent(kode)}`, {
    vedTilstand: (ny) => { t = ny; tegn(); },
    vedBrudd: (brutt) => melding(brutt ? 'Mistet kontakten med quizen. Prøver igjen …' : ''),
  });
}
