import { trygg } from '/strom.js';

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

  // ---------- hytta ----------
  elg: svg('elg', `
    <path fill="#d8b078" d="M74 58C50 60 26 50 10 24c12 4 18 6 24 4 0-8-2-16 2-22 6 8 8 18 18 20 4-6 6-12 12-16 2 16 8 30 18 38zM128 54c24 0 48-12 60-38-12 6-18 8-24 6 0-8 0-16-4-22-6 10-8 18-16 22-6-6-8-12-14-14 0 16-6 32-14 40z"/>
    <path fill="#6b4423" d="M62 72L34 64c2 18 14 28 32 26zM140 70l28-12c0 20-10 30-28 30z"/>
    <path fill="#7d5230" d="M64 66c10-18 66-20 74-2 8 20-2 44 4 70 8 40-76 46-82 6-2-26 12-46 4-74z"/>
    <path fill="#a87b52" d="M62 142c8-18 70-22 80-2 10 46-82 56-80 2z"/>
    ${oye(84, 82, 14, 3, 3)}${oye(120, 80, 17, -4, 4)}
    <ellipse cx="86" cy="140" rx="6" ry="8" fill="#2e1a0d"/><ellipse cx="118" cy="138" rx="6" ry="8" fill="#2e1a0d"/>
    <path d="M78 162c16 12 36 10 48-2"/><path fill="#7d5230" d="M94 184c-2 8 2 14 8 14s10-8 8-14z"/>`),

  rev: svg('rev', `
    <path fill="#e8722a" d="M40 84L30 14l52 34zM160 82l12-70-54 34z"/><path fill="#2e1a0d" stroke="none" d="M42 56l-5-30 22 16zM158 54l6-30-22 16z"/>
    <path fill="#e8722a" d="M28 92c10-34 40-50 74-50 36 0 62 18 72 48-4 40-40 82-72 100-34-16-70-56-74-98z"/>
    <path fill="#fff" d="M30 100c24-4 48 10 56 38l16 34 14-34c8-28 32-42 58-40-8 36-42 74-72 92-32-16-66-52-72-90z"/>
    ${oye(70, 92, 14, 4, 2)}${oye(134, 88, 17, -5, 3)}
    <ellipse cx="102" cy="172" rx="14" ry="10" fill="#2e1a0d"/><path d="M50 70l26-2M122 62l28 6M60 132l-30 6M62 144l-24 16M144 130l30 4M142 144l24 14" stroke-width="4"/>`),

  kakao: svg('kakao', `
    <path stroke="#b9855a" stroke-width="6" d="M74 34c-10-10 8-16-2-28M104 30c-10-10 8-16-2-28M132 36c-10-10 8-16-2-28"/>
    <path stroke-width="18" d="M152 84c36-8 40 56-6 58"/><path stroke="#b23a26" stroke-width="9" d="M152 84c36-8 40 56-6 58"/>
    <path fill="#b23a26" d="M36 62h122l-8 110c-2 14-16 22-54 22s-50-8-52-22z"/>
    <ellipse cx="97" cy="62" rx="61" ry="17" fill="#5a3018"/>
    <path fill="#fff" d="M56 60c-2-16 16-20 22-10 4-16 28-16 30-2 14-8 30 0 26 14-18 10-60 12-78-2z"/>
    <path stroke="#fff" stroke-width="5" d="M46 152c10-8 14 8 24 0s14 8 24 0 14 8 24 0 14 8 26 0"/>
    ${oye(80, 106, 13, 4, 3)}${oye(118, 104, 15, -4, 3)}<path d="M82 130c10 10 26 10 34-2"/>`),

  vaffel: svg('vaffel', `
    <path fill="#e2a24a" d="M100 60c2-30 40-40 48-12 26-4 38 26 18 44 18 18 6 44-18 40-6 26-36 28-48 10-12 20-44 16-48-10-26 4-36-24-18-42-20-16-8-46 18-42 8-28 46-18 48 12z"/>
    <path stroke="#a8671f" stroke-width="4" d="M60 46l82 92M40 66l66 78M84 40l76 80M140 44l-84 94M162 70l-64 72M114 46L40 124"/>
    <path fill="#c4183c" stroke-width="4" d="M72 58c10-14 44-16 56-2 14 12 10 24-2 26 2 14-8 18-12 6-8 10-20 8-22-2-14 6-30-10-20-28z"/>
    <path fill="#fff" stroke-width="4" d="M84 56c-2-14 12-18 18-10 10-6 20 2 16 12-8 6-26 8-34-2z"/>
    ${oye(80, 112, 13, 4, 2)}${oye(120, 110, 15, -4, 2)}<path d="M84 136c10 8 24 8 32-2"/>
    <path fill="#f4f7ff" d="M18 170c50 12 116 12 164-2-12 24-38 28-82 28s-70-6-82-26z"/>`),

  vedkubbe: svg('vedkubbe', `
    <path fill="#7a4a22" d="M56 42l92-18c26 34 28 92 6 130l-94 26z"/><path stroke="#4a2a12" stroke-width="5" d="M96 46l44-8M104 70l52-8M108 158l40-10M130 92l34-4"/>
    <ellipse cx="58" cy="111" rx="42" ry="70" fill="#e8bf83"/><ellipse cx="58" cy="111" rx="31" ry="54" stroke="#b07a3e" stroke-width="4"/>
    ${oye(44, 88, 13, 3, 3)}${oye(74, 86, 15, -4, 3)}<path d="M40 130c10 12 26 10 34-4"/><path fill="#ff9aa8" stroke="none" d="M30 110h12v8H30zM76 108h12v8H76z"/>
    <path fill="#5f8547" d="M140 24c0-18 18-24 28-14-2 14-14 20-28 14z"/><path stroke="#7a4a22" stroke-width="8" d="M130 30l10-8"/>`),

  sokk: svg('sokk', `
    <path fill="#8f9aa5" d="M66 30l66-6 4 78c2 18 34 18 48 36 12 26-10 46-38 44-34-2-70-16-76-42-4-30-6-70-4-110z"/>
    <path fill="#fff" d="M56 20l82-8 4 28-84 8z"/><path stroke="#b23a26" stroke-width="9" d="M68 60l66-6M68 76l66-6"/>
    <path fill="#b23a26" d="M146 128c18 2 32 6 40 18 6 24-14 38-38 36 12-18 10-38-2-54z"/>
    ${oye(86, 102, 13, 3, 4)}${oye(116, 100, 11, -2, 4)}<path d="M88 132c8-8 20-8 28-2"/>
    <path fill="#58c8ff" stroke-width="4" d="M52 128c8 12 8 20 0 21-9 0-8-10 0-21zM44 166c7 10 7 17 0 18-8 0-7-9 0-18zM66 182c6 8 6 14 0 15-7 0-6-7 0-15z"/>`),

  // ---------- fest ----------
  rakett: svg('rakett', `
    <path fill="#ff9d00" d="M80 152c-4 20-2 34 6 46 4-10 8-12 12-8 4 4 6 8 10 6 2-8 4-10 10-8 4-12 4-22 0-36z"/>
    <path fill="#d62839" d="M70 112l-32 30 2 34 38-24zM130 112l32 30-2 34-38-24z"/>
    <path fill="#f4f7ff" d="M100 4c32 28 40 70 28 152H72C60 74 70 30 100 4z"/><path fill="#d62839" d="M100 4c14 12 22 26 27 42H74c5-16 12-30 26-42z"/>
    <circle cx="100" cy="84" r="27" fill="#58c8ff"/>${oye(92, 82, 10, 3, 2)}${oye(112, 80, 12, -3, 2)}<path d="M88 128c8 8 18 8 26-1"/>
    <path stroke="#ffd500" stroke-width="6" d="M22 40l12 8M20 70h14M170 36l-10 10M182 66l-14 2"/>`),

  ballong: svg('ballong', `
    <path d="M102 144c-16 14 14 24-2 52" stroke-width="5"/><path fill="#d6286b" d="M92 144l-10 14h34l-12-14z"/>
    <path fill="#ff5d8f" d="M30 74C30 34 62 6 100 6s72 28 72 68c0 38-34 70-70 74-38-4-72-36-72-74z"/>
    <path stroke="#fff" stroke-width="9" d="M52 60c2-16 12-26 26-32"/>
    ${oye(82, 74, 15, 4, 3)}${oye(126, 70, 19, -5, 4)}<path d="M82 104c14 14 34 12 46-4"/><path fill="#ffb3cb" stroke="none" d="M54 92h16v9H54zM140 90h16v9h-16z"/>`),

  discokule: svg('discokule', `
    <path stroke-width="6" d="M100 0v26"/><path fill="#8d99ae" d="M86 20h28v14H86z"/>
    <circle cx="100" cy="108" r="76" fill="#c3cfe2"/>
    <path fill="#fff" stroke="none" d="M64 62h22v18H64zM118 128h22v20h-22zM44 106h18v18H44z"/><path fill="#ff5d8f" stroke="none" d="M120 62h20v18h-20zM66 150h18v14H66z"/><path fill="#58c8ff" stroke="none" d="M42 84h20v18H42zM142 106h22v18h-22z"/><path fill="#ffd500" stroke="none" d="M92 42h20v14H92zM92 152h20v16H92z"/>
    <path stroke-width="3" d="M34 70c40 14 92 14 132 0M25 104c50 12 100 12 150 0M34 146c40 12 92 12 132 0M100 32v152M62 42c-18 44-18 88 0 132M138 42c18 44 18 88 0 132"/>
    ${oye(80, 98, 15, 4, 3)}${oye(124, 94, 18, -5, 3)}<path stroke-width="7" d="M80 128c12 12 32 10 44-3"/>
    <path stroke="#ffd500" stroke-width="6" d="M10 40l16 10M6 180l18-12M190 36l-16 12M194 178l-18-10"/>`),

  pizza: svg('pizza', `
    <path fill="#ffc94d" d="M22 56C70 30 130 28 180 50L104 190c-6 8-14 6-18-2z"/>
    <path fill="#ffc94d" stroke-width="4" d="M62 140c-2 18 2 26 8 26s8-8 6-18M128 142c2 12 0 22-6 22"/>
    <path fill="#c98136" d="M12 50C62 14 140 12 190 44c4 14-8 22-18 18-48-18-98-18-144 6-12 4-22-8-16-18z"/>
    <circle cx="64" cy="82" r="11" fill="#c4183c" stroke-width="4"/><circle cx="142" cy="80" r="12" fill="#c4183c" stroke-width="4"/><circle cx="98" cy="158" r="10" fill="#c4183c" stroke-width="4"/>
    ${oye(88, 98, 14, 3, 3)}${oye(120, 100, 12, -3, 3)}<path d="M86 124c8 8 22 8 30 0"/><path stroke="#3f8f3a" stroke-width="6" d="M100 62l10 6M76 114l-6 6"/>`),

  robot: svg('robot', `
    <path stroke-width="6" d="M100 42V18"/><circle cx="100" cy="12" r="9" fill="#ff3b3b"/>
    <path fill="#8d99ae" d="M36 44l128-6 4 80-134 4z"/><path fill="#cfd8e6" d="M50 58l98-4 2 48-98 4z"/>
    ${oye(80, 80, 16, 3, 2)}${oye(122, 76, 12, -2, 2)}<path d="M22 66v34M178 62v34" stroke-width="9"/>
    <path fill="#6c7890" d="M52 126l98-4 4 62H48z"/><path fill="#ffd500" d="M70 138h20v16H70z"/><circle cx="114" cy="146" r="8" fill="#ff3b3b"/><circle cx="136" cy="144" r="8" fill="#37c871"/>
    <path stroke-width="4" d="M68 170h66"/><path stroke-width="8" d="M50 136l-26 24M152 134l28 14"/>`),

  kaktus: svg('kaktus', `
    <path fill="#3f9b4f" d="M74 152V50c0-38 54-38 54 0v102z"/><path fill="#3f9b4f" d="M76 112H54c-22 0-28-14-28-44 0-18 24-18 24 0 0 14 4 18 12 18h14zM126 96h16c8 0 10-6 10-20 0-18 24-18 24 0 0 32-8 46-28 46h-22z"/>
    <path fill="#ff5d8f" d="M100 24c-18 0-22-18-8-20 6-8 18-2 18 4 14 0 10 18-10 16z"/>
    ${oye(90, 70, 12, 3, 3)}${oye(114, 68, 10, -2, 3)}<path d="M90 98c8-8 18-8 24-1"/><path stroke="#e9ffe4" stroke-width="4" d="M84 120l6 5M112 116l6-5M100 134v8M38 72l-6 4M164 84l6 4"/>
    <path fill="#c9672f" d="M58 152h86l-12 44H70z"/><path fill="#de7f42" d="M50 144h102v18H50z"/>`),

  // ---------- påske ----------
  hare: svg('hare', `
    <path fill="#c9a27a" d="M72 78C44 58 40 18 56 6c22 2 34 36 34 64z"/><path fill="#ffb3c8" stroke="none" d="M70 62C56 48 52 26 58 18c12 6 18 24 20 40z"/>
    <path fill="#c9a27a" d="M112 70c0-26 18-50 38-52 8 14-8 26-2 40-6 14-18 20-26 22z"/><path fill="#ffb3c8" stroke="none" d="M122 62c2-16 10-28 20-33 0 10-8 18-5 28-4 6-9 8-13 10z"/>
    <path fill="#c9a27a" d="M40 118c0-36 28-54 60-54s62 18 60 54c-2 36-30 56-60 56s-60-20-60-56z"/>
    <path fill="#fff4e0" stroke-width="4" d="M66 140c4-18 62-20 70-2 2 22-16 32-34 32s-36-10-36-30z"/>
    ${oye(78, 104, 17, 4, 3)}${oye(124, 100, 21, -6, 4)}
    <path fill="#ff7aa8" d="M92 128h20l-10 11z"/><path d="M102 139v6M86 146c6 6 12 4 16-1 6 6 12 6 18-1"/><path fill="#fff" stroke-width="4" d="M94 149h16v19H94zM102 149v18"/>
    <path stroke-width="4" d="M62 138l-34-6M62 148l-32 8M142 136l34-8M142 146l32 6"/>`),

  kylling: svg('kylling', `
    <path stroke="#f08a1c" stroke-width="7" d="M84 172l-4 20m-12 2l12-4 10 6M118 172l6 18m-12 4l12-4 12 4"/>
    <path fill="#ffdf3a" d="M32 110c0-48 30-76 68-76 40 0 70 30 68 76-2 42-30 66-68 66-40 0-68-24-68-66z"/>
    <path d="M88 36c-12-14-6-26 2-28M100 33c-2-16 8-26 18-24M110 36c6-10 18-12 24-6"/>
    <path fill="#ffc400" d="M34 106c-20 6-26 26-18 42 14 0 26-8 32-20zM166 102c18-10 28-24 28-38-16-2-28 6-36 16z"/>
    ${oye(78, 84, 19, 5, 4)}${oye(126, 80, 23, -7, 5)}
    <path fill="#f08a1c" d="M84 112l20-12 22 10-20 10z"/><path fill="#c9580c" d="M88 116l18 6 16-6c-2 18-28 22-34 0z"/>
    <path stroke="#e0a800" stroke-width="5" d="M74 146l8 6 8-6M104 152l8 6 8-6"/><path fill="#ff9aa8" stroke="none" d="M44 106h14v9H44zM144 106h14v9h-14z"/>`),

  egg: svg('egg', `
    <path fill="#ff9ac1" d="M100 6c38 0 70 62 68 110-2 44-30 74-68 74s-68-30-68-74C30 68 62 6 100 6z"/>
    <path fill="#7fe0c3" d="M42 72l14 12 16-12 14 12 14-12 16 12 14-12 14 12 14-12 8 26-22 0H52l-18-2z"/>
    <path stroke="#fff" stroke-width="7" d="M34 148c14-12 18 10 32 0s18 10 34 0 18 10 32 0 16 8 32-2"/><path stroke="#ffd21f" stroke-width="7" d="M62 42l12 10 12-10 14 10 12-10 14 10 10-9"/>
    ${oye(80, 112, 15, 4, 4)}${oye(124, 108, 18, -5, 4)}<path d="M86 134c8 10 26 10 34-1"/>
    <path stroke-width="4" d="M134 16l-10 16 14 6-8 14"/>`),

  appelsin: svg('appelsin', `
    <circle cx="98" cy="112" r="76" fill="#ff9420"/><path fill="#3f9b4f" d="M100 36c10-26 40-32 62-22-8 24-34 32-60 24z"/><path stroke="#7a4a12" stroke-width="8" d="M98 40l-4-18"/>
    <path fill="#ffd9a0" d="M172 96c14 34-4 76-42 90 4-14-6-18-2-30 14-12 34-36 44-60z"/><path fill="#ff9420" d="M130 184c18 14 44 10 58-8-10-8-22-6-28-14-8 10-18 16-30 22z"/>
    ${oye(72, 96, 17, 4, 4)}${oye(116, 92, 20, -5, 4)}<path d="M70 130c14 16 38 14 50-4"/>
    <path stroke="#c9580c" stroke-width="5" d="M40 92v1M46 136v1M62 158v1M92 168v1M58 64v1M140 66v1"/>
    <path stroke="#58c8ff" stroke-width="5" d="M22 40l10 10M14 62l14 4M42 24l6 12"/>`),

  lam: svg('lam', `
    <path stroke-width="11" d="M66 160l-4 32M134 158l8 32"/>
    <path fill="#fff" d="M50 76c-10-24 18-40 34-28 8-22 42-20 48 0 22-8 42 14 30 34 22 12 18 42-4 46 2 24-26 38-42 24-12 20-40 18-48 0-20 10-42-8-36-28-22-10-14-44 18-48z"/>
    <path fill="#4a3a44" d="M62 82c-22-10-38-4-42 12 14 10 32 10 44 2zM140 78c18-14 36-12 42 2-10 14-28 18-42 10z"/>
    <path fill="#5d4a56" d="M66 76c10-12 58-14 70-2 6 26-4 52-12 64-10 12-34 12-44 2-12-14-20-38-14-64z"/>
    <path fill="#fff" d="M66 78c-4-22 16-28 26-20 8-12 28-8 30 2 12-2 20 8 14 20-12 8-50 10-70-2z"/>
    ${oye(86, 98, 14, 3, 3)}${oye(118, 94, 17, -4, 4)}<path fill="#ffb3c8" stroke-width="4" d="M94 122h16l-8 9z"/><path stroke="#fff" stroke-width="4" d="M90 138c8 5 18 4 24-2"/>`),

  paskelilje: svg('paskelilje', `
    <path stroke="#2f7d3a" stroke-width="11" d="M100 122c8 26-6 44 2 72"/><path fill="#3f9b4f" d="M102 188c-38-6-54-34-60-62 34 6 56 28 60 62zM106 186c14-36 34-48 60-52 0 28-20 50-60 52z"/>
    <g fill="#ffe14d"><ellipse cx="100" cy="34" rx="23" ry="32"/><ellipse cx="146" cy="60" rx="23" ry="32" transform="rotate(62 146 60)"/><ellipse cx="142" cy="106" rx="23" ry="32" transform="rotate(122 142 106)"/><ellipse cx="98" cy="126" rx="23" ry="30"/><ellipse cx="54" cy="104" rx="23" ry="32" transform="rotate(58 54 104)"/><ellipse cx="54" cy="58" rx="23" ry="32" transform="rotate(118 54 58)"/></g>
    <path fill="#ff9420" d="M60 80c-2-10 8-12 12-20 8 0 12-8 22-6 8-6 16 0 24 2 4 8 14 8 16 18 6 6 2 16 0 22-2 10-12 10-18 18-10-2-16 6-26 2-10 2-14-6-22-10 0-10-10-14-8-26z"/>
    ${oye(84, 78, 12, 3, 3)}${oye(114, 75, 15, -4, 3)}<path d="M84 98c8 8 22 8 30-2"/>`),

  // Til det nedtonede designet: uten øyne.
  kaffe: svg('kaffe', `
    <path stroke="#8fa3a8" d="M78 44c-8-10 8-16 0-28M104 44c-8-10 8-16 0-28"/>
    <path d="M144 84h14c30 0 30 48 0 48h-18"/>
    <path fill="#f7f5ee" d="M38 66h108v66c0 24-16 38-38 38H76c-22 0-38-14-38-38z"/>
    <path fill="#2f6f73" d="M38 94h108v26H38z"/><path d="M26 184h132"/>`),

  lyspaere: svg('lyspaere', `
    <path fill="#f0c766" d="M100 20c-36 0-60 26-60 58 0 24 14 38 24 50 6 8 8 14 8 22h56c0-8 2-14 8-22 10-12 24-26 24-50 0-32-24-58-60-58z"/>
    <path d="M84 148V104l-12-14M116 148V104l12-14M84 104h32"/>
    <path fill="#8fa3a8" d="M74 150h52v14H74zM80 164h40l-8 18H88z"/>`),

  blyant: svg('blyant', `
    <g transform="rotate(45 100 100)"><path fill="#d9a441" d="M80 44h40v98H80z"/><path fill="#c96f5a" d="M80 18h40v18H80z"/><path fill="#b9c6c9" d="M80 34h40v14H80z"/><path fill="#f3ddb8" d="M80 142h40l-20 40z"/><path fill="#111" stroke="none" d="M93 168h14l-7 14z"/><path stroke-width="4" d="M93 48v94M107 48v94"/></g>`),

  kompass: svg('kompass', `
    <path fill="#8fa3a8" d="M88 14h24v18H88z"/><circle cx="100" cy="108" r="76" fill="#2f6f73"/><circle cx="100" cy="108" r="60" fill="#f7f5ee"/>
    <path stroke-width="4" d="M100 54v10M100 152v10M46 108h10M144 108h10"/>
    <path fill="#c96f5a" d="M128 72l-18 46-20-20z"/><path fill="#9fb8c8" d="M72 144l18-46 20 20z"/>`),

  plante: svg('plante', `
    <path stroke="#3d7a5b" stroke-width="7" d="M100 134V64"/>
    <path fill="#5f9c79" d="M100 104c-4-34-26-50-60-50 0 34 24 52 60 50zM100 84c2-34 24-54 58-56 2 34-20 58-58 56z"/>
    <path fill="#c98a5a" d="M52 126h96v20H52zM60 146h80l-10 40H70z"/>`),

  paraply: svg('paraply', `
    <path stroke-width="7" d="M100 98v66c0 24-32 24-32 2"/><path d="M100 18v12"/>
    <path fill="#3f6d8e" d="M20 102c0-42 36-72 80-72s80 30 80 72c-10-12-30-12-40 0-10-12-30-12-40 0-10-12-30-12-40 0-10-12-30-12-40 0z"/>
    <path stroke-width="4" d="M100 30c-26 18-40 42-40 72M100 30c26 18 40 42 40 72"/>`),

  pokal: svg('pokal', `
    <path d="M56 46H28c0 34 12 52 38 54M144 46h28c0 34-12 52-38 54"/>
    <path fill="#e3b14f" d="M54 26h92v44c0 34-18 54-46 54s-46-20-46-54z"/><path fill="#c98f2e" d="M90 122h20v28H90z"/>
    <path fill="#2f6f73" d="M62 150h76v30H62z"/><path stroke="#fbeabf" stroke-width="7" d="M72 42v26c0 10 3 18 8 24"/>`),
};

// Streak-flammen. Tungene blafrer i hver sin takt (se felles.css), og den vokser med rekka.
export const FLAMME = svg('flamme', `
    <g class="tunge"><path fill="#ff3d1f" d="M100 190c-44 0-70-30-66-70 3-30 22-44 24-74 14 14 18 30 16 44 8-22 22-46 20-80 26 22 46 52 44 86 8-8 12-20 10-32 22 22 32 48 28 72-6 34-32 54-76 54z"/></g>
    <g class="tunge indre"><path fill="#ff9d00" d="M100 178c-28 0-46-20-42-46 2-18 14-28 16-44 10 12 12 24 10 34 10-14 18-30 16-50 18 18 30 38 28 62 6-6 8-14 8-22 12 16 16 32 12 46-6 14-22 20-48 20z"/>
      <path fill="#ffe14d" d="M100 170c-18 0-28-12-25-28 2-12 11-19 13-31 12 10 19 22 17 35 5-4 8-11 8-17 10 10 13 23 9 31-4 7-12 10-22 10z"/></g>
    ${oye(83, 138, 11, 2, 3)}${oye(117, 135, 13, -2, 3)}
    <path fill="#5c000d" d="M86 157c10 12 26 11 32-3-8 5-24 6-32 3z"/>`);

// Flammen med antall på rad. Varm glød fra fem på rad.
export const flamme = (rekke, fra) =>
  `<span class="rekke${rekke >= fra + 2 ? ' het' : ''}" style="--n:${Math.min(rekke - fra, 4)}" title="${rekke} riktige på rad">${FLAMME}<b>${rekke}</b></span>`;

export const FIGURNAVN = {
  nisse: 'Nisse', rein: 'Reinsdyr', juletre: 'Juletre', lutefisk: 'Lutefisk', pinnekjott: 'Pinnekjøtt', akevitt: 'Akevitt',
  elg: 'Elg', rev: 'Rev', kakao: 'Kakao', vaffel: 'Vaffel', vedkubbe: 'Vedkubbe', sokk: 'Våt sokk',
  rakett: 'Rakett', ballong: 'Ballong', discokule: 'Discokule', pizza: 'Pizza', robot: 'Robot', kaktus: 'Kaktus',
  hare: 'Påskehare', kylling: 'Kylling', egg: 'Påskeegg', appelsin: 'Appelsin', lam: 'Lam', paskelilje: 'Påskelilje',
  kaffe: 'Kaffekopp', lyspaere: 'Lyspære', blyant: 'Blyant', kompass: 'Kompass', plante: 'Plante', paraply: 'Paraply',
};

// Samme ord gir samme tegning, så skjermen ikke tror at noe er endret og starter animasjonen på nytt.
const ferdige = new Map();
export function wordart(...linjer) {
  const nokkel = linjer.join('\n');
  if (!ferdige.has(nokkel)) ferdige.set(nokkel, tegnWordart(linjer, `wa${ferdige.size}`));
  return ferdige.get(nokkel);
}

function tegnWordart(linjer, p) {
  const to = linjer.length > 1;
  const buer = to
    ? ['M60 190Q500 60 940 190', 'M40 345Q500 430 960 325']
    : ['M50 200Q500 60 950 200'];
  const lag = (tekst, i) => {
    // Korte ord strekkes ikke lenger enn at bokstavene fortsatt er bokstaver.
    const str = to ? Math.min([150, 190][i], [1500, 1900][i] / tekst.length) : Math.min(190, 1650 / tekst.length);
    const bredde = Math.min([800, 820][i], tekst.length * str * 0.62);
    const t = (ekstra) => `<text class="wa-tekst" font-size="${str}" text-anchor="middle" ${ekstra}><textPath href="#${p}b${i}" startOffset="50%" textLength="${bredde}" lengthAdjust="spacingAndGlyphs">${trygg(tekst)}</textPath></text>`;
    let ut = '';
    for (let d = 14; d > 0; d -= 2) ut += t(`transform="translate(${d} ${d})" style="fill:var(--wa-skygge);stroke:var(--wa-dyp)" stroke-width="3"`);
    return ut + t(`style="fill:var(--wa-glo);stroke:var(--wa-glo)" stroke-width="16"`) + t(`fill="url(#${p}f)" stroke="#111" stroke-width="5" paint-order="stroke"`);
  };
  return `<svg class="wordart" viewBox="0 0 1000 ${to ? 420 : 240}" role="img" aria-label="${trygg(linjer.join(' '))}"><defs>
    <linearGradient id="${p}f" x1="0" y1="0" x2="0" y2="1">${[0, .35, .55, .6, 1].map((o, i) => `<stop offset="${o}" style="stop-color:var(--wa${i})"/>`).join('')}</linearGradient>
    ${buer.map((d, i) => `<path id="${p}b${i}" d="${d}"/>`).join('')}</defs>${linjer.map(lag).join('')}</svg>`;
}
