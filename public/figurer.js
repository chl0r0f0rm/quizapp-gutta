// Alt er tegnet for hånd i SVG. Skjevt med vilje.
const svg = (navn, innhold) =>
  `<svg class="figur figur-${navn}" viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="#111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${innhold}</svg>`;

const oye = (x, y, r, px = 0, py = 0, p = r / 2.6) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + px}" cy="${y + py}" r="${p}" fill="#111" stroke="none"/>`;

export const FIGUR = {
  nisse: svg('nisse', `
    <path fill="#e2001a" d="M38 92C44 40 90 8 142 22c24 8 38 34 34 62-12-18-26-24-38-20l14 26z"/>
    <circle cx="176" cy="90" r="14" fill="#fff"/>
    <path fill="#ffc9a3" d="M44 92c-6 40 18 70 54 68 38-2 60-32 54-72z"/>
    <path fill="#fff" d="M30 88c30-14 96-20 128-8 8 4 6 20-4 20-36-8-84-4-116 8-12 2-18-16-8-20z"/>
    <path fill="#fff" d="M42 128c10 14 20 10 30 4 12 10 34 8 44-4 14 8 26 4 36-8 6 44-20 74-52 72-34 0-60-26-58-64z"/>
    ${oye(76, 108, 13, 4, 3)}${oye(122, 102, 18, -6, -4)}
    <path fill="#ff5a6e" d="M90 122c-4 14 22 18 24 2 0-12-20-14-24-2z"/>
    <path fill="#5c000d" d="M84 150c10 10 28 8 36-4-2 22-32 26-36 4z"/><path fill="#fff" d="M98 152h10v9H98z"/>
    <path stroke-width="6" d="M60 92l22-2M108 80l28 4"/>`),

  rein: svg('rein', `
    <path stroke="#7a4a12" stroke-width="10" d="M70 62C52 48 46 30 50 8M54 36L30 24M60 50L36 50M128 60c20-12 30-28 28-52M152 36l26-8M144 48l28 6"/>
    <path fill="#a8672a" d="M56 78L20 66c0 20 16 34 38 32zM142 76l38-14c0 22-16 34-38 34z"/>
    <path fill="#b87333" d="M56 76c8-26 80-28 88-2 8 26-2 50-8 72-6 40-62 42-70 2-4-24-16-46-10-72z"/>
    <path fill="#e8b97e" d="M66 142c10-18 58-18 70 0 2 46-66 52-70 0z"/>
    ${oye(78, 88, 22, 2, 2, 5)}${oye(124, 86, 24, -3, 3, 5)}
    <ellipse cx="101" cy="132" rx="17" ry="13" fill="#ff1030"/><path stroke="#fff" stroke-width="4" d="M92 128l6-4"/>
    <ellipse cx="101" cy="166" rx="13" ry="16" fill="#3a0008"/><path fill="#ff8fa0" stroke="none" d="M93 174c4-6 14-6 16 0-2 8-14 8-16 0z"/>
    <path d="M62 58l20-6M118 50l22 6"/>`),

  juletre: svg('juletre', `
    <path fill="#7a4a12" d="M88 164l24-2 4 28-30 2z"/>
    <path fill="#0a9b34" d="M112 18c4 20 18 28 32 36l-18 2c8 18 22 26 38 36l-24 2c10 22 24 32 42 44-44 34-124 38-164 22 18-10 30-24 36-42l-22 2c16-14 26-28 30-46l-16 2c24-18 48-30 66-58z"/>
    <path stroke="#ffd500" stroke-width="7" d="M76 72c20 12 38 8 54-6M54 112c30 18 62 12 92-10M36 152c44 18 94 8 128-18"/>
    <path fill="#ffd500" d="M108 2l7 13 15-1-11 11 7 14-15-5-12 10 1-16-14-8 16-3z"/>
    <circle cx="66" cy="134" r="10" fill="#ff00a8"/><circle cx="142" cy="136" r="11" fill="#e2001a"/><circle cx="104" cy="62" r="7" fill="#39ff14"/>
    ${oye(88, 92, 12, 4, 4)}${oye(118, 90, 12, -4, 4)}
    <path d="M90 122c8-10 22-10 30-2"/><path fill="#ff9aa8" stroke="none" d="M66 104h14v8H66zM126 102h14v8h-14z"/>
    <path fill="#58c8ff" stroke-width="3" d="M138 66c8 10 8 18 1 19-8 0-8-9-1-19z"/>`),

  lutefisk: svg('lutefisk', `
    <ellipse cx="100" cy="162" rx="92" ry="24" fill="#f4f7ff"/><ellipse cx="100" cy="158" rx="70" ry="14" fill="#c9d7f5" stroke-width="3"/>
    <g class="dirr"><path fill="#f6eeb6" fill-opacity=".94" d="M30 148c-12-30 8-50 26-64 14-30 58-46 86-24 28 14 40 40 32 66-2 26-30 32-52 28-30 8-76 14-92-6z"/>
    <path stroke="#fff" stroke-width="7" d="M62 92c12-16 30-24 46-24M50 112l4-8"/>
    ${oye(84, 104, 15, 5, 5)}${oye(126, 98, 11, -3, 5)}
    <path d="M86 134c10-8 28-10 40-2"/></g>
    <circle cx="36" cy="162" r="9" fill="#39ff14"/><circle cx="54" cy="170" r="9" fill="#39ff14"/><circle cx="166" cy="160" r="9" fill="#39ff14"/>
    <path stroke="#8fbf3f" stroke-width="5" d="M60 42c-10-10 8-16-2-28M102 30c-10-10 8-14-2-26M146 40c-10-10 8-16-2-28"/>`),

  pinnekjott: svg('pinnekjott', `
    <path fill="#fff5dc" d="M140 22c-4-18 22-22 24-6 16-4 20 18 4 24L118 92l-24-20z"/>
    <path fill="#a33a1e" d="M104 60c26-4 44 18 38 46-8 44-50 80-92 78-34-4-40-42-18-66 22-26 44-54 72-58z"/>
    <path fill="#f3c9a0" stroke-width="4" d="M96 74c20-4 32 10 28 28-8 34-40 62-72 62-20-4-22-26-8-42 16-20 32-44 52-48z"/>
    <path fill="#c4522e" stroke-width="3" d="M92 90c12-2 18 6 14 18-8 22-28 38-48 36-10-4-8-16 0-24 10-12 20-28 34-30z"/>
    ${oye(70, 116, 11, 3, -3)}${oye(98, 102, 13, -4, 4)}
    <path d="M72 142c10 4 22-2 28-12"/><path stroke="#fff" stroke-width="5" d="M128 90c2 8 0 18-4 26"/>`),

  akevitt: svg('akevitt', `
    <g transform="rotate(9 100 100)"><path fill="#7a4a12" d="M84 8h30v22H84z"/>
    <path fill="#ffe9a8" d="M82 28h34v28c0 16 26 20 26 46v76c0 10-6 14-14 14H70c-8 0-14-4-14-14v-76c0-26 26-30 26-46z"/>
    <path fill="#ffb400" stroke="none" d="M59 98c20-8 60 8 80 0v80c0 8-4 11-11 11H70c-7 0-11-3-11-11z"/>
    <path fill="#fff" stroke-width="4" d="M58 106h82v56H58z"/>
    ${oye(82, 124, 11, 4, 2)}${oye(116, 126, 14, -5, -3)}
    <path d="M78 146c12 12 32 10 42-2"/><path fill="#ff4f6d" stroke="none" d="M62 136h12v8H62zM124 142h12v8h-12z"/>
    <path stroke="#fff" stroke-width="6" d="M92 38v18"/></g>
    <path stroke="#ffd500" stroke-width="6" d="M20 52l14 8M16 84h16M170 40l12-12M178 68l16-4"/>`),

  kull: svg('kull', `
    <path fill="#e2001a" d="M62 36l62-8 8 84c4 16 34 14 48 32 10 24-10 42-34 40-30 0-62-10-72-34z"/>
    <path fill="#fff" d="M52 26l78-12 6 30-78 10z"/><path fill="#0a9b34" d="M140 124c18 4 34 10 40 22 8 24-12 40-34 38 8-18 8-40-6-60z"/>
    <path fill="#2b2b2b" d="M60 22l10-20 20 4 4 16zM92 18L98 0l24 2 4 12z"/><path fill="#444" d="M22 190l8-24 24-4 14 20-10 12zM66 194l10-20 22 2 6 18z"/>
    ${oye(90, 84, 11, 1, 5)}${oye(116, 80, 11, -1, 5)}<path d="M92 112c8-8 18-8 26-2"/>`),

  krekel: svg('krekel', `
    <path stroke-width="6" d="M84 130L40 78 22 168M104 134L68 84 60 182M132 138l10 44M152 130l22 44"/>
    <path fill="#39b54a" d="M40 128c30-30 90-34 122-16 14 10 10 28-6 32-40 10-92 10-116-16z"/>
    <path fill="#86e05a" d="M36 122c36-26 72-28 98-14-28 20-64 26-98 14z"/>
    <circle cx="156" cy="106" r="28" fill="#39b54a"/>${oye(148, 98, 11, -2, 3)}${oye(172, 96, 11, -2, 3)}
    <path d="M148 120h20M148 80c-10-30-30-46-54-50M168 78c2-30 14-48 28-56"/>`),

  gris: svg('gris', `
    <path fill="#ff9ec0" d="M34 108c0-40 36-62 72-60 40 0 68 26 66 62-2 38-34 58-70 56-38 0-68-20-68-58z"/>
    <path fill="#ff7aa8" d="M50 68L38 34l36 16zM140 58l30-26-2 40z"/>
    ${oye(76, 88, 14, 4, 4)}${oye(128, 84, 18, -6, 4)}
    <ellipse cx="102" cy="118" rx="28" ry="19" fill="#ff5f96"/><path stroke-width="8" d="M92 114v8M112 114v8"/>
    <path d="M80 144c14 10 32 8 44-2"/><path fill="#e2001a" d="M62 162c24 10 56 10 80-2l4 18c-28 12-60 12-88 2z"/><path fill="#ffd500" d="M92 168h20v22H92z"/>
    <path fill="#ffd500" d="M76 46l4-34 16 16 12-22 10 22 18-14-2 32c-18-6-40-6-58 0z"/>`),
};

// Hvilken figur som dukker opp ved hvilken hendelse.
export const REAKSJONSFIGUR = {
  feil: ['juletre', 'rein', 'lutefisk'],
  riktig: ['gris', 'nisse'],
  ingen: ['krekel'],
  sist: ['kull'],
};

let wa = 0;
export function wordart(...linjer) {
  const p = `wa${++wa}`;
  const to = linjer.length > 1;
  const buer = to
    ? ['M60 190Q500 60 940 190', 'M40 345Q500 430 960 325']
    : ['M50 200Q500 60 950 200'];
  const lag = (tekst, i) => {
    // Korte ord strekkes ikke lenger enn at bokstavene fortsatt er bokstaver.
    const str = to ? [150, 190][i] : Math.min(190, 1650 / tekst.length);
    const bredde = Math.min([800, 820][i], tekst.length * str * 0.62);
    const t = (ekstra) => `<text class="wa-tekst" font-size="${str}" text-anchor="middle" ${ekstra}><textPath href="#${p}b${i}" startOffset="50%" textLength="${bredde}" lengthAdjust="spacingAndGlyphs">${tekst}</textPath></text>`;
    let ut = '';
    for (let d = 14; d > 0; d -= 2) ut += t(`transform="translate(${d} ${d})" fill="#6b0012" stroke="#2b0005" stroke-width="3"`);
    return ut + t(`fill="#fff" stroke="#fff" stroke-width="16"`) + t(`fill="url(#${p}f)" stroke="#111" stroke-width="5" paint-order="stroke"`);
  };
  return `<svg class="wordart" viewBox="0 0 1000 ${to ? 420 : 240}" role="img" aria-label="${linjer.join(' ')}"><defs>
    <linearGradient id="${p}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff200"/><stop offset=".35" stop-color="#ff9d00"/><stop offset=".55" stop-color="#ff0033"/><stop offset=".6" stop-color="#39ff14"/><stop offset="1" stop-color="#00a13a"/></linearGradient>
    ${buer.map((d, i) => `<path id="${p}b${i}" d="${d}"/>`).join('')}</defs>${linjer.map(lag).join('')}</svg>`;
}
