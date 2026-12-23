// Sammenligner det lagene skriver: store bokstaver, tegnsetting, småord og små skrivefeil skal ikke avgjøre noe.
const utenAksent = (c) => ('æøå'.includes(c) ? c : c.normalize('NFD').replace(/\p{M}/gu, ''));
export const norm = (s) => [...String(s).normalize('NFC').toLocaleLowerCase('nb')].map(utenAksent).join('').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const kjerne = (s) => norm(s).replace(/^(en|ei|et|den|det|de|the) (?=.)/, '').replaceAll(' ', '');

// Så mange bokstaver som må byttes, legges til eller fjernes for å komme fra a til b.
export function bokstaverUnna(a, b) {
  let rad = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ny = [i];
    for (let j = 1; j <= b.length; j++) ny[j] = Math.min(rad[j] + 1, ny[j - 1] + 1, rad[j - 1] + (a[i - 1] !== b[j - 1]));
    rad = ny;
  }
  return rad[b.length];
}

// Er to svar i praksis det samme? Tall må stemme helt.
export function sammeSvar(a, b) {
  const [x, y] = [kjerne(a), kjerne(b)];
  return x === y || (Math.min(x.length, y.length) >= 6 && !/\d/.test(x + y) && bokstaverUnna(x, y) <= 1);
}

// 'riktig', 'nesten' eller 'feil'. «Elgen», «en elg» og «elger» godtas for «elg».
export function vurderGjett(gjett, ord) {
  const g = kjerne(gjett);
  const o = kjerne(ord);
  if (!g) return 'feil';
  const former = [o, ...['en', 'n', 'et', 't', 'a', 'er', 'r', 'ene', 'ne'].map((e) => o + e)];
  if (o.endsWith('e')) former.push(`${o.slice(0, -1)}a`);
  if (former.includes(g)) return 'riktig';
  const unna = Math.min(...former.map((f) => bokstaverUnna(g, f)));
  if (o.length >= 5 && unna <= 1) return 'riktig';
  return o.length >= 5 && unna <= 2 ? 'nesten' : 'feil';
}
