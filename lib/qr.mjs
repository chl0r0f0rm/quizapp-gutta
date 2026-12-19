// Liten QR-koder: byte-modus, feilretting L, versjon 1–5 (opptil 106 tegn).
// Holder til en nettadresse og gjør at spillet ikke trenger noen pakker.
const DATA = [0, 19, 34, 55, 80, 108];
const ECC = [0, 7, 10, 15, 20, 26];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 0x11d;
}
const gang = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function reedSolomon(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const neste = new Array(gen.length + 1).fill(0);
    gen.forEach((g, j) => {
      neste[j] ^= g;
      neste[j + 1] ^= gang(g, EXP[i]);
    });
    gen = neste;
  }
  const rest = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const f = rest[i];
    if (f) gen.forEach((g, j) => { rest[i + j] ^= gang(g, f); });
  }
  return rest.slice(data.length);
}

const MASKER = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function straff(m) {
  const n = m.length;
  let p = 0;
  const linjer = [];
  for (let i = 0; i < n; i++) {
    linjer.push(m[i].map(Number).join(''));
    linjer.push(m.map((rad) => Number(rad[i])).join(''));
  }
  for (const l of linjer) {
    for (const t of l.match(/0{5,}|1{5,}/g) ?? []) p += t.length - 2;
    for (let i = 0; i + 11 <= n; i++) {
      const s = l.slice(i, i + 11);
      if (s === '10111010000' || s === '00001011101') p += 40;
    }
  }
  let morke = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) morke++;
      if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
    }
  }
  return p + Math.floor(Math.abs((morke * 100) / (n * n) - 50) / 5) * 10;
}

export function qrMatrise(tekst) {
  const bytes = [...new TextEncoder().encode(tekst)];
  const v = DATA.findIndex((d, i) => i && bytes.length + 2 <= d);
  if (v < 1) throw new Error('Adressen er for lang for QR-koden');
  const n = 17 + 4 * v;

  let bits = '0100' + bytes.length.toString(2).padStart(8, '0');
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  bits += '0000';
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0').slice(0, DATA[v] * 8);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; data.length < DATA[v]; i++) data.push(i % 2 ? 0x11 : 0xec);
  const strom = [...data, ...reedSolomon(data, ECC[v])].map((b) => b.toString(2).padStart(8, '0')).join('');

  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const fast = Array.from({ length: n }, () => new Array(n).fill(false));
  const sett = (r, c, verdi) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    m[r][c] = verdi;
    fast[r][c] = true;
  };
  const finner = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        sett(r0 + r, c0 + c, d <= 1 || d === 3);
      }
    }
  };
  for (let i = 8; i < n - 8; i++) {
    sett(6, i, i % 2 === 0);
    sett(i, 6, i % 2 === 0);
  }
  finner(0, 0);
  finner(0, n - 7);
  finner(n - 7, 0);
  if (v > 1) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) sett(n - 7 + r, n - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
    }
  }

  const format = (mat, maske) => {
    const d = (1 << 3) | maske; // 01 = nivå L
    let rest = d << 10;
    for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
    const f = ((d << 10) | rest) ^ 0x5412;
    const bit = (i) => ((f >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) mat[i][8] = bit(i);
    mat[7][8] = bit(6);
    mat[8][8] = bit(7);
    mat[8][7] = bit(8);
    for (let i = 9; i < 15; i++) mat[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) mat[8][n - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) mat[n - 15 + i][8] = bit(i);
    mat[n - 8][8] = true;
  };
  for (let i = 0; i < 9; i++) { fast[i][8] = true; fast[8][i] = true; }
  for (let i = 0; i < 8; i++) { fast[8][n - 1 - i] = true; fast[n - 1 - i][8] = true; }

  let i = 0;
  for (let hoyre = n - 1; hoyre >= 1; hoyre -= 2) {
    if (hoyre === 6) hoyre = 5;
    for (let vert = 0; vert < n; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = hoyre - j;
        const opp = ((hoyre + 1) & 2) === 0;
        const r = opp ? n - 1 - vert : vert;
        if (!fast[r][c]) m[r][c] = strom[i++] === '1';
      }
    }
  }

  let best = null;
  MASKER.forEach((f, nr) => {
    const kopi = m.map((rad, r) => rad.map((x, c) => (fast[r][c] ? x : x !== f(r, c))));
    format(kopi, nr);
    const p = straff(kopi);
    if (!best || p < best.p) best = { p, kopi };
  });
  return best.kopi;
}

export function qrSvg(tekst) {
  const m = qrMatrise(tekst);
  const n = m.length + 8;
  let d = '';
  m.forEach((rad, r) => rad.forEach((x, c) => { if (x) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR-kode til spillet"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
