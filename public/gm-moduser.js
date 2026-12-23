// Gamemaster i Siste lag står, Bløffen, Hvem i rommet og Tegn og gjett.
import { Lerret } from '/lerret.js';
import { hjerter } from '/moduser.js';
import { poeng, sett, trygg } from '/strom.js';

// Det tallet nede til høyre betyr i hver spillform. kategorier: om de to andre valgene er med.
export const FORMER = {
  klassisk: { tall: 'Spørsmål', valg: [10, 20, 30, 40, 50], vanlig: 20, kategorier: true },
  jeopardy: { kategorier: true },
  bondesjakk: { kategorier: true },
  overlev: { tall: 'Liv', valg: [1, 2, 3, 4, 5], vanlig: 3, kategorier: true },
  bloff: { tall: 'Runder', valg: [5, 8, 10, 15], vanlig: 8, kategorier: true },
  hvem: { tall: 'Runder', valg: [5, 10, 15, 20], vanlig: 10 },
  tegn: { tall: 'Tegninger per {lag|spiller}', valg: [1, 2, 3], vanlig: 1 },
};
export const erModus = (form) => ['overlev', 'bloff', 'hvem', 'tegn'].includes(form);

export const HJELP = {
  overlev: 'Alle svarer på hvert spørsmål. Feil svar koster et liv, og tida blir kortere underveis. {Lag|Spillere} uten liv blir spøkelser og kan plage de andre. Siste {lag|spiller} med liv vinner. Krever to {lag|spillere}. ',
  bloff: '{Lagene skriver hvert|Spillerne skriver hver} sitt falske svar, og så skal de finne det riktige blant løgnene. 100 poeng for sannheten og 50 for {hvert lag man|hver spiller du} lurer. Krever tre {lag|spillere}, og er best med fire eller flere. ',
  hvem: 'Alle stemmer på {laget|den} påstanden passer best på. De som stemmer som flertallet, får 100 poeng. Krever tre {lag|spillere}. ',
  tegn: '{Ett lag|Én spiller} tegner på mobilen, og tegningen vises på TV-en. De andre gjetter. Raske gjett gir mest, og tegneren får 50 for hver{t lag|} som klarer det. Krever to {lag|spillere}. ',
};

export const KNAPPER = { skriv: 'Vis svarene nå', velg: 'Avslør nå', stem: 'Vis resultatet nå', ord: 'Velg ord for {laget|spilleren}', tegn: 'Stopp og vis ordet' };

export function status(t) {
  const m = t.modus;
  const n = t.tavle.length;
  return {
    skriv: `${m.antallLevert} av ${n} {lag|spillere} har skrevet en løgn`,
    velg: `${m.antallLevert} av ${n} {lag|spillere} har valgt`,
    stem: `${m.antallLevert} av ${n} {lag|spillere} har stemt`,
    ord: `${m.tegner?.navn} velger ord`,
    tegn: `${m.antallRiktige} av ${Math.max(0, n - 1)} {lag|spillere} har gjettet ordet`,
    fasit: 'Resultatet vises på storskjermen',
  }[t.fase];
}

const avslutt = (t) => (t.fase === 'fasit' ? '<div class="knapper"><button data-resultat>Avslutt og vis resultatet</button></div>' : '');
const navn = (lag) => lag.map((l) => trygg(l.navn)).join(', ');

export function naa(t) {
  const m = t.modus;
  const hvor = `<p class="hvor">Runde ${t.nr} av ${t.antall}${m.tema ? ` · ${trygg(m.tema)}` : ''}</p>`;
  if (m.form === 'bloff') {
    const svar = (m.svarene ?? []).map((x) => `<li class="${x.sant ? 'rett' : ''}"><span>${trygg(x.tekst)}<small>${x.sant ? '' : x.av.length ? `Løgn av ${navn(x.av)}` : 'Fra spørsmålet'}${x.valgtAv?.length ? ` · valgt av ${navn(x.valgtAv)}` : ''}</small></span></li>`).join('');
    return `${hvor}<p class="tekst">${trygg(m.tekst)}</p><ul class="svarliste">${svar || `<li class="rett">${trygg(m.riktig)}</li>`}</ul>
      <p class="fakta"><strong>Til opplesning etterpå</strong>${trygg(m.fakta)}</p>${avslutt(t)}`;
  }
  if (m.form === 'hvem') {
    const res = (m.resultat ?? []).filter((x) => x.stemmer.length).map((x) => `<li class="${x.topp ? 'topp' : ''}"><b>${x.stemmer.length}</b><span>${trygg(x.navn)}<small>${navn(x.stemmer)}</small></span></li>`).join('');
    return `${hvor}<p class="tekst">${trygg(m.tekst)}</p>${res ? `<ul class="svarliste">${res}</ul>` : ''}${avslutt(t)}`;
  }
  const ord = m.ord ? `<p class="tekst">Ordet er «${trygg(m.ord)}»</p>` : `<p class="tekst">Velger mellom ${(m.forslag ?? []).map((o) => `«${trygg(o)}»`).join(', ')}</p>`;
  return `${hvor}${ord}${t.fase === 'ord' ? '' : '<div class="gmtegn"><canvas id="lerret"></canvas><div id="gjettene"></div></div>'}${avslutt(t)}`;
}

export const lerret = new Lerret();
export function etterNaa(t) {
  if (t.modus?.form !== 'tegn') return;
  if (lerret.nr !== t.runde || t.fase === 'ord') lerret.tom(t.runde);
  const el = document.getElementById('lerret');
  if (!el) return;
  lerret.fest(el);
  const m = t.modus;
  sett(document.getElementById('gjettene'), m.gjett.toReversed().slice(0, 14).map((g) => `<p class="${g.dom}"><span><b>${trygg(g.navn)}</b> ${trygg(g.tekst)}</span>${t.fase === 'tegn' && g.dom !== 'riktig' && !m.riktige.includes(g.lag) ? `<button data-godkjenn="${g.nr}">Godkjenn</button>` : ''}</p>`).join('') || '<p>Ingen har gjettet ennå.</p>');
}

// Det laget har gjort i denne runden, under navnet i listen.
export function lagstatus(t, s) {
  const m = t.modus;
  const linje = (tekst, klasse = '') => `<div class="svar ${klasse}">${tekst}</div>`;
  if (t.fase === 'slutt') return '';
  if (t.fase === 'fasit') {
    const h = (t.historikk[s.nr] ?? []).find((x) => x.nr === t.nr);
    return h ? linje(`<b>${h.poeng ? `+${poeng(h.poeng)}` : '0'}</b> ${trygg(h.svar || (m.form === 'bloff' ? 'Valgte ingenting' : 'Leverte ikke'))}${h.lurte ? `, lurte ${h.lurte}` : ''}`, h.poeng ? 'ja' : 'nei') : '';
  }
  if (!s.paa) return linje('Frakoblet', 'tom');
  if (m.form === 'bloff') {
    const l = m.levert?.[s.nr];
    if (t.fase === 'skriv') return l?.logn ? linje(`«${trygg(l.logn)}»`) : linje('Skriver …', 'tom');
    return l?.valgt ? linje(`Valgte «${trygg(l.valgt)}»`) : linje('Har ikke valgt ennå', 'tom');
  }
  if (m.form === 'hvem') return m.levert?.[s.nr] ? linje(`Stemte på ${trygg(m.levert[s.nr])}`) : linje('Har ikke stemt ennå', 'tom');
  if (s.nr === m.tegner?.nr) return linje('Tegner nå');
  return m.riktige?.includes(s.nr) ? linje('✓ Har gjettet ordet', 'ja') : linje('Gjetter', 'tom');
}

export const livknapper = (t, s) => {
  const n = trygg(s.navn);
  return `<button data-liv="-1" data-nr="${s.nr}" aria-label="Ta et liv fra ${n}">−1</button>${s.liv ? hjerter(s.liv, t.modus.liv) : '<span class="ute">Spøkelse</span>'}<button data-liv="1" data-nr="${s.nr}" aria-label="Gi ${n} et liv">+1</button>`;
};
