// Felles for skjermene i Siste lag står, Bløffen, Hvem i rommet og Tegn og gjett.
export const MODUSNAVN = { overlev: 'Siste {lag|spiller} står', bloff: 'Bløffen', hvem: 'Hvem i rommet?', tegn: 'Tegn og gjett' };
export const FORMNAVN = { klassisk: 'Klassisk quiz', jeopardy: 'Jeopardy', bondesjakk: 'Bondesjakk', ...MODUSNAVN };

// Så mange lag eller spillere tar hver spillform. Lobbyen tar imot så mange som den største.
export const PLASS = { klassisk: 60, overlev: 60, jeopardy: 30, bondesjakk: 30, bloff: 30, hvem: 30, tegn: 30 };
export const FLEST = Math.max(...Object.values(PLASS));

// Bondesjakk: så mange ruter kan brettet ha bortover. Bare de store brettene kan kreve fire på rad.
export const BRETT = [3, 4, 5];
export const paaRad = (rad) => `${rad === 4 ? 'Fire' : 'Tre'} på rad`;

const hjerte = (fullt) => `<svg class="hjerte${fullt ? '' : ' brukt'}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1.500 11 1.500 6.800 1.500 3.500 4 1.500 6.800 1.500c2.200 0 4.200 1.200 5.200 3.300 1-2.100 3-3.300 5.200-3.300 2.800 0 5.300 2 5.300 5.300C22.500 11 19 15 12 21z"/></svg>`;
// Mer enn fem liv får gamemaster delt ut, og da holder det med et tall.
export const hjerter = (liv, maks) => `<span class="hjerter" role="img" aria-label="${liv} liv">${liv > 5 ? `${hjerte(true)}<b>${liv}</b>` : Array.from({ length: Math.max(liv, maks) }, (_, i) => hjerte(i < liv)).join('')}</span>`;

export const SPOK = '<svg class="figur" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 92V46C14 22 30 6 50 6s36 16 36 40v46l-12-9-12 10-12-10-12 10-12-10z" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/><ellipse cx="37" cy="42" rx="6" ry="9" fill="#111"/><ellipse cx="63" cy="42" rx="6" ry="9" fill="#111"/><ellipse cx="50" cy="63" rx="9" ry="11" fill="#111"/><path d="M12 56C2 54 1 44 6 38M88 56c10-2 11-12 6-18" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="39" r="2" fill="#fff"/><circle cx="61" cy="39" r="2" fill="#fff"/></svg>';

// Bløffen avsløres i tur og orden på TV-en: løgnene som lurte færrest først, og sannheten til slutt.
const STEG = 1.1; // sekunder mellom hver
export function avsloring(svarene) {
  const lurte = svarene.map((_, i) => i).filter((i) => !svarene[i].sant && svarene[i].valgtAv.length).sort((a, b) => svarene[a].valgtAv.length - svarene[b].valgtAv.length);
  const sant = 0.8 + lurte.length * STEG;
  // De ingen gikk på, vises sammen med sannheten.
  return { sant, start: svarene.map((_, i) => (lurte.includes(i) ? 0.8 + lurte.indexOf(i) * STEG : sant)) };
}
