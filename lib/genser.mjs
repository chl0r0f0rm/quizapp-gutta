// Strikker julegenser-mønsteret som en SVG-flis. Hvert tegn under er én maske.
const REIN = [
  '.......w.w..w.w..',
  '.......w.w..w.w..',
  '........www.www..',
  '..........w.w....',
  '..........www....',
  '.........wwkww...',
  '.........wwwwwn..',
  'w.......wwww.....',
  '.wwwwwwwwwww.....',
  '.wwwwwwwwwww.....',
  '.wwwwwwwwwww.....',
  '.w.w.....w.w.....',
  '.w.w.....w.w.....',
  '.w.w.....w.w.....',
  '.k.k.....k.k.....',
];
const TRE = [
  '.....y.....',
  '....yyy....',
  '.....g.....',
  '....ggg....',
  '...gggng...',
  '....ggg....',
  '...ggggg...',
  '..gyggggg..',
  '...ggggg...',
  '..gggggyg..',
  '.ggnggggggg',
  '..ggggggg..',
  '.gggggngggg',
  '.....k.....',
  '.....k.....',
];
const FNUGG = [
  '...........',
  '.....w.....',
  '.w...w...w.',
  '..w.www.w..',
  '...w.w.w...',
  '..w.www.w..',
  '.wwwwywwww.',
  '..w.www.w..',
  '...w.w.w...',
  '..w.www.w..',
  '.w...w...w.',
  '.....w.....',
  '...........',
  '...........',
  '...........',
];
const FARGER = { r: '#d3001b', R: '#a80016', G: '#00812f', g: '#39ff14', w: '#fff7e6', y: '#ffd500', k: '#2b0a0a', n: '#ff00a8' };
const BREDDE = 48;

const gjenta = (monster) => monster.repeat(Math.ceil(BREDDE / monster.length)).slice(0, BREDDE);
const roter = (s, n) => s.slice(n) + s.slice(0, n);

function bort(bunn) {
  return [
    gjenta('yy..').replaceAll('.', bunn),
    gjenta('.yy.').replaceAll('.', bunn),
    gjenta('w').replaceAll('.', bunn),
    gjenta('w..w').replaceAll('.', bunn === 'r' ? 'G' : 'r'),
    gjenta('w').replaceAll('.', bunn),
    gjenta('..n...').replaceAll('.', bunn),
  ];
}

function band(bunn, forskyv) {
  const rader = REIN.map((_, i) => `${REIN[i]}...${TRE[i]}...${FNUGG[i]}...`);
  return ['.'.repeat(BREDDE), ...rader, '.'.repeat(BREDDE)].map((r) => {
    let rad = roter(r, forskyv).replaceAll('.', bunn);
    // Neongrønne trær på grønn bunn og rosa neser på rødt: skal se litt feil ut.
    return rad;
  });
}

export function genserSvg() {
  const rader = [...bort('r'), ...band('r', 0), ...bort('G'), ...band('G', 24)];
  const b = 10;
  const h = 9;
  const stier = {};
  rader.forEach((rad, y) => {
    for (let x = 0; x < BREDDE; x++) {
      // Hver maske er en liten V av to skrå parallellogrammer.
      const X = x * b;
      const Y = y * h;
      (stier[rad[x]] ??= []).push(`M${X} ${Y - 3}l5 5v8l-5 -5zM${X + 10} ${Y - 3}l-5 5v8l5 -5z`);
    }
  });
  const B = BREDDE * b;
  const H = rader.length * h;
  // Første rad tegnes en gang til nederst så flisen går sømløst i hverandre.
  const ekstra = [...rader[0]].map((t, x) => `<path fill="${FARGER[t]}" d="M${x * b} ${H - 3}l5 5v8l-5 -5zM${x * b + 10} ${H - 3}l-5 5v8l5 -5z"/>`).join('');
  const deler = Object.entries(stier).map(([t, d]) => `<path fill="${FARGER[t]}" d="${d.join('')}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${B}" height="${H}" viewBox="0 0 ${B} ${H}"><path fill="#5c000d" d="M0 0h${B}v${H}H0z"/><g stroke="#000" stroke-opacity=".28" stroke-width=".8">${deler}${ekstra}</g></svg>`;
}
