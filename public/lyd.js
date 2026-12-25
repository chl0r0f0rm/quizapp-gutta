// Syntetiske lyder: ingen opptak, bare regning og dårlig smak.
// Sangene i bakgrunnen og laglydene i team_sounds er vertens egne filer.
let ctx = null;
let ut = null;
export let paa = false;

export function settLyd(v) {
  paa = v;
  if (v && !ctx) {
    ctx = new AudioContext();
    ut = ctx.createGain();
    ut.gain.value = 0.8;
    // Holder igjen når mange lag bråker samtidig, så det ikke sprenger i TV-høyttaleren.
    const tak = ctx.createDynamicsCompressor();
    tak.threshold.value = -14;
    tak.ratio.value = 12;
    tak.attack.value = 0.002;
    tak.release.value = 0.12;
    ut.connect(tak).connect(ctx.destination);
  }
  if (ctx) v ? ctx.resume() : ctx.suspend();
}

// ---------- bakgrunnsmusikk ----------
// Bare storskjermen kaller denne. Musikken stopper og fortsetter sammen med resten av lyden.
const MUSIKK_VOLUM = 0.35;
const MUSIKK_DEMPET = 0.06;
let musikkVolum = null;
export async function musikk() {
  if (!ctx || musikkVolum) return;
  musikkVolum = ctx.createGain();
  musikkVolum.gain.value = MUSIKK_VOLUM;
  musikkVolum.connect(ctx.destination);
  let neste = hentSang(0);
  for (let nr = 1; ; nr++) {
    const buffer = await neste;
    if (!buffer) { // ingen brukbare sanger: helt greit, prøv igjen neste gang lyden slås på
      musikkVolum = null;
      return;
    }
    neste = hentSang(nr); // hentes mens denne spiller, så det ikke blir et hull mellom sangene
    const k = ctx.createBufferSource();
    k.buffer = buffer;
    k.connect(musikkVolum);
    k.start();
    await new Promise((ferdig) => { k.onended = ferdig; });
  }
}

// Sangene i mappen etter hverandre, og forfra når den siste er ferdig. Filer som ikke lar seg spille, hoppes over.
async function hentSang(nr) {
  try {
    const sanger = await (await fetch('/musikk.json')).json();
    for (let i = 0; i < sanger.length; i++) {
      const navn = sanger[(nr + i) % sanger.length];
      try {
        const svar = await fetch(`/musikk/${encodeURIComponent(navn)}`);
        return await ctx.decodeAudioData(await svar.arrayBuffer());
      } catch (e) {
        console.warn(`Får ikke spilt ${navn}:`, e);
      }
    }
  } catch (e) {
    console.warn('Får ikke hentet musikken:', e);
  }
  return null;
}

// Musikken viker plass mens en laglyd eller fanfare spilles.
function demp(sekunder) {
  if (!musikkVolum) return;
  const g = musikkVolum.gain;
  const t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(MUSIKK_DEMPET, t, 0.04);
  g.setTargetAtTime(MUSIKK_VOLUM, t + sekunder, 0.35);
}

// Nettleseren krever et klikk på siden før den får lage lyd.
export async function vekk() {
  if (paa) await ctx?.resume();
}

function tone({ type = 'sine', fra, til = fra, start = 0, varighet, styrke = 0.3, anslag = 0.005 }) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(fra, t);
  o.frequency.exponentialRampToValueAtTime(til, t + varighet);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + anslag);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighet);
  o.connect(g).connect(ut);
  o.start(t);
  o.stop(t + varighet + 0.05);
  return o;
}

// Falsk bjelle: overtoner som ikke helt stemmer.
const bjelle = (start, f = 2100) => [1, 1.52, 2.37, 3.1].forEach((x, i) => tone({ fra: f * x * (1 + Math.random() * 0.02), start, varighet: 0.35 - i * 0.06, styrke: 0.16 / (i + 1) }));

// ---------- laglyder ----------
// h er hvor lyst og raskt lyden spilles: 1 er vanlig, høyere er helium.
let stoyBuffer;
function kilde(start, varighet, { type, fra, til, vib, stoy }, h) {
  const t = ctx.currentTime + start / h;
  const slutt = t + varighet / h;
  let k;
  if (stoy) {
    stoyBuffer ??= (() => {
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    })();
    k = ctx.createBufferSource();
    k.buffer = stoyBuffer;
    k.loop = true;
  } else {
    k = ctx.createOscillator();
    k.type = type;
    k.frequency.setValueAtTime(fra * h, t);
    k.frequency.exponentialRampToValueAtTime((til ?? fra) * h, slutt);
    if (vib) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = vib[0];
      g.gain.setValueAtTime(vib[1] * h, t);
      g.gain.linearRampToValueAtTime((vib[2] ?? vib[1]) * h, slutt);
      o.connect(g).connect(k.frequency);
      o.start(t);
      o.stop(slutt);
    }
  }
  k.start(t);
  k.stop(slutt + 0.05);
  return { k, t, slutt };
}

// Én stemme: kilde, gjennom «munnfiltre», med skjelving og volum.
function stemme(h, start, varighet, o) {
  const { k, t, slutt } = kilde(start, varighet, o, h);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.styrke ?? 0.4, t + (o.anslag ?? 0.01));
  if (o.hold) g.gain.setValueAtTime(o.styrke ?? 0.4, t + (varighet * 0.75) / h);
  g.gain.exponentialRampToValueAtTime(0.0001, slutt);
  if (o.skjelv) {
    const l = ctx.createOscillator();
    const d = ctx.createGain();
    const sk = ctx.createGain();
    l.type = 'square';
    l.frequency.setValueAtTime(o.skjelv[0] * h, t);
    l.frequency.linearRampToValueAtTime(o.skjelv[1] * h, slutt);
    d.gain.value = 0.45;
    sk.gain.value = 0.55;
    l.connect(d).connect(sk.gain);
    l.start(t);
    l.stop(slutt);
    g.connect(sk).connect(ut);
  } else g.connect(ut);
  for (const [type, f0, f1, q] of o.filter ?? [['allpass', 1000, 1000, 1]]) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0 * h, t);
    f.frequency.linearRampToValueAtTime(f1 * h, slutt);
    f.Q.value = q;
    k.connect(f).connect(g);
  }
}

const LAGLYD = [
  // Våt promp
  (h) => {
    stemme(h, 0, 0.75, { type: 'sawtooth', fra: 105, til: 58, vib: [9, 14, 30], skjelv: [34, 16], styrke: 0.9, hold: true, filter: [['lowpass', 700, 260, 4]] });
    stemme(h, 0.82, 0.14, { type: 'sawtooth', fra: 130, til: 170, skjelv: [40, 50], styrke: 0.7, filter: [['lowpass', 600, 800, 3]] });
  },
  // Stolt rap
  (h) => {
    stemme(h, 0, 0.95, { type: 'sawtooth', fra: 92, til: 70, vib: [23, 18], skjelv: [27, 21], styrke: 1.6, hold: true, filter: [['bandpass', 420, 720, 4], ['bandpass', 900, 1150, 6]] });
    stemme(h, 0, 0.95, { stoy: true, styrke: 0.12, skjelv: [27, 21], filter: [['bandpass', 700, 900, 2]] });
  },
  // Boing
  (h) => stemme(h, 0, 1.1, { type: 'triangle', fra: 160, til: 330, vib: [15, 120, 4], styrke: 0.8, hold: true }),
  // Trist trombone
  (h) => [[233, 226], [220, 214], [208, 150]].forEach(([fra, til], i) => stemme(h, i * 0.27, i === 2 ? 0.8 : 0.25, { type: 'sawtooth', fra, til, vib: [6, i === 2 ? 10 : 2], styrke: 0.6, anslag: 0.04, hold: true, filter: [['lowpass', 500, 1300, 2]] })),
  // Luftsirene
  (h) => [[0, 0.12], [0.17, 0.12], [0.34, 0.6]].forEach(([s, v]) => [440, 446, 554].forEach((f) => stemme(h, s, v, { type: 'sawtooth', fra: f * 1.05, til: f * 0.96, styrke: 0.3, hold: true }))),
  // Gal geit
  (h) => stemme(h, 0, 1, { type: 'sawtooth', fra: 520, til: 390, vib: [17, 55, 85], styrke: 1.1, hold: true, filter: [['bandpass', 900, 800, 5], ['bandpass', 1900, 1700, 7]] }),
  // Sur gummiand
  (h) => [0, 0.22, 0.4].forEach((s, i) => stemme(h, s, 0.17, { type: 'square', fra: 330 + i * 30, til: 210, styrke: 2.2, hold: true, filter: [['bandpass', 1250, 800, 4]] })),
  // Fall fra taket
  (h) => {
    stemme(h, 0, 0.85, { type: 'sine', fra: 1900, til: 220, vib: [7, 30], styrke: 0.5, hold: true });
    stemme(h, 0.88, 0.3, { type: 'sine', fra: 130, til: 40, styrke: 1 });
    stemme(h, 0.88, 0.2, { stoy: true, styrke: 0.5, filter: [['lowpass', 900, 200, 1]] });
  },
  // Full nisse
  (h) => [0, 0.3, 0.62].forEach((s, i) => stemme(h, s, i === 2 ? 0.45 : 0.22, { type: 'sawtooth', fra: 135 - i * 12, til: 95 - i * 12, vib: [5, 8], styrke: 2, anslag: 0.04, hold: true, filter: [['bandpass', 460, 380, 5], ['bandpass', 820, 700, 7]] })),
  // Laserpistol
  (h) => [0, 0.16, 0.32, 0.48].forEach((s) => stemme(h, s, 0.15, { type: 'square', fra: 2400, til: 180, styrke: 0.4, hold: true })),
  // Mobil fra 2004
  (h) => [0, 4, 9, 2, 11, 5, 12, 7].forEach((n, i) => stemme(h, i * 0.1, 0.09, { type: 'square', fra: 880 * 2 ** (n / 12), styrke: 0.22, hold: true })),
  // Bilalarm
  (h) => [0, 0.26, 0.52, 0.78].forEach((s, i) => stemme(h, s, 0.25, { type: 'square', fra: i % 2 ? 1250 : 620, til: i % 2 ? 620 : 1250, styrke: 0.25, hold: true })),
  // Deppa ku
  (h) => stemme(h, 0, 1.25, { type: 'sawtooth', fra: 150, til: 98, vib: [4, 5], styrke: 1.5, anslag: 0.15, hold: true, filter: [['bandpass', 260, 520, 4], ['bandpass', 700, 900, 7]] }),
  // Panisk kubjelle
  (h) => [0, 0.11, 0.22, 0.33, 0.44, 0.55, 0.66].forEach((s) => [562, 845].forEach((f) => stemme(h, s, 0.1, { type: 'square', fra: f, styrke: 0.75, anslag: 0.002, filter: [['bandpass', 800, 800, 2]] }))),
  // Dårlig vits: ba-dum-tss
  (h) => {
    stemme(h, 0, 0.16, { type: 'sine', fra: 230, til: 110, styrke: 1 });
    stemme(h, 0.18, 0.2, { type: 'sine', fra: 160, til: 60, styrke: 1 });
    stemme(h, 0.46, 0.75, { stoy: true, styrke: 0.5, anslag: 0.003, filter: [['highpass', 5500, 6500, 1]] });
  },
  // Hes hane
  (h) => [[0, 0.13, 480, 620], [0.15, 0.13, 640, 660], [0.3, 0.22, 700, 980], [0.53, 0.65, 900, 430]].forEach(([s, v, fra, til]) => stemme(h, s, v, { type: 'sawtooth', fra, til, vib: [31, 25, 60], styrke: 1.3, hold: true, filter: [['bandpass', 1300, 1000, 4], ['bandpass', 2600, 2200, 6]] })),
  // Nervøs kalkun
  (h) => [0, 0.5].forEach((s) => stemme(h, s, 0.42, { type: 'sawtooth', fra: 640, til: 330, skjelv: [19, 15], vib: [17, 140, 90], styrke: 1.2, hold: true, filter: [['bandpass', 1000, 700, 3]] })),
  // Dass i fistel
  (h) => {
    stemme(h, 0, 1.2, { stoy: true, styrke: 0.9, anslag: 0.12, hold: true, filter: [['bandpass', 1800, 260, 1.5]] });
    [0.75, 0.9, 1.02, 1.12, 1.2].forEach((s, i) => stemme(h, s, 0.09, { type: 'sine', fra: 170 + i * 25, til: 420 + i * 40, styrke: 0.8 }));
  },
  // Knirkete dør
  (h) => stemme(h, 0, 1.2, { type: 'sawtooth', fra: 46, til: 95, vib: [3, 12, 22], styrke: 2.6, anslag: 0.05, hold: true, filter: [['bandpass', 1100, 2300, 14], ['bandpass', 2100, 3300, 14]] }),
  // Snorkende onkel
  (h) => {
    stemme(h, 0, 0.65, { stoy: true, styrke: 3, skjelv: [24, 30], anslag: 0.2, hold: true, filter: [['bandpass', 300, 520, 3]] });
    stemme(h, 0, 0.65, { type: 'sawtooth', fra: 62, til: 78, skjelv: [24, 30], styrke: 0.8, anslag: 0.2, hold: true, filter: [['lowpass', 500, 700, 2]] });
    stemme(h, 0.75, 0.55, { type: 'sine', fra: 1150, til: 700, vib: [6, 25], styrke: 0.4, anslag: 0.1 });
  },
  // Kjempenys
  (h) => {
    [0, 0.2, 0.4].forEach((s, i) => stemme(h, s, 0.16, { type: 'sawtooth', fra: 260 + i * 60, til: 330 + i * 80, styrke: 1.4, anslag: 0.06, filter: [['bandpass', 800, 1100, 4]] }));
    stemme(h, 0.64, 0.4, { stoy: true, styrke: 0.95, anslag: 0.004, hold: true, filter: [['bandpass', 3200, 900, 0.8]] });
    stemme(h, 0.64, 0.3, { type: 'sawtooth', fra: 520, til: 170, styrke: 1, hold: true, filter: [['bandpass', 1000, 600, 3]] });
  },
  // Talentløs kazoo
  (h) => [[0, 0.16, 392], [0.18, 0.16, 370], [0.36, 0.16, 415], [0.54, 0.6, 349]].forEach(([s, v, f]) => stemme(h, s, v, { type: 'sawtooth', fra: f * 0.94, til: f * 1.03, vib: [7, 9], skjelv: [95, 105], styrke: 1, anslag: 0.03, hold: true, filter: [['bandpass', 1500, 1700, 2], ['bandpass', 3100, 3000, 4]] })),
  // Ødelagt robot
  (h) => [180, 520, 90, 760, 300, 110, 640, 60].forEach((f, i) => stemme(h, i * 0.12, 0.11, { type: 'square', fra: f, til: i % 3 ? f : f * 2.2, skjelv: [60, 45], styrke: 0.35, hold: true })),
  // Slapp ballong
  (h) => stemme(h, 0, 1.25, { type: 'sawtooth', fra: 900, til: 260, vib: [13, 160, 60], skjelv: [44, 22], styrke: 1, hold: true, filter: [['bandpass', 1700, 700, 3]] }),
  // Sint veps
  (h) => [[0, 0.5, 205, 260], [0.5, 0.25, 260, 190], [0.75, 0.45, 190, 330]].forEach(([s, v, fra, til]) => [1, 1.03].forEach((x) => stemme(h, s, v, { type: 'sawtooth', fra: fra * x, til: til * x, vib: [11, 12], styrke: 0.7, hold: true, filter: [['bandpass', 1600, 2000, 1]] }))),
  // Slurpete gløgg
  (h) => {
    stemme(h, 0, 0.7, { stoy: true, styrke: 2.8, skjelv: [38, 62], anslag: 0.08, hold: true, filter: [['bandpass', 500, 2400, 5]] });
    stemme(h, 0.82, 0.5, { type: 'sawtooth', fra: 185, til: 120, vib: [5, 4], styrke: 2, anslag: 0.06, filter: [['bandpass', 750, 650, 4], ['bandpass', 1150, 1000, 6]] });
  },
  // Knust julekule
  (h) => {
    stemme(h, 0, 0.12, { stoy: true, styrke: 0.9, anslag: 0.002, filter: [['highpass', 2500, 4000, 1]] });
    [3100, 4200, 2650, 5300, 3700, 4700, 2900, 3900].forEach((f, i) => stemme(h, 0.03 + i * 0.085, 0.3, { type: 'triangle', fra: f, til: f * 0.99, styrke: 0.35, anslag: 0.002 }));
  },
  // Damplokomotiv
  (h) => {
    [311, 370, 466].forEach((f) => [[0, 0.25], [0.32, 0.5]].forEach(([s, v]) => stemme(h, s, v, { type: 'triangle', fra: f * 0.95, til: f, styrke: 0.4, anslag: 0.04, hold: true })));
    [0.88, 1.02, 1.16, 1.3].forEach((s) => stemme(h, s, 0.11, { stoy: true, styrke: 0.9, filter: [['bandpass', 900, 500, 1]] }));
  },
  // Hikke
  (h) => [0, 0.42, 0.95].forEach((s, i) => stemme(h, s, 0.13, { type: 'sawtooth', fra: 240 + i * 50, til: 760 + i * 120, styrke: 1.8, anslag: 0.008, hold: true, filter: [['bandpass', 700, 1500, 3]] })),
  // Klovnehorn
  (h) => [[0, 0.2, 290], [0.24, 0.32, 215]].forEach(([s, v, f]) => [1, 1.5].forEach((x) => stemme(h, s, v, { type: 'square', fra: f * x, til: f * x * 0.92, vib: [28, 10], styrke: 0.8, hold: true, filter: [['bandpass', 850, 700, 2]] }))),
];

// Hver lyd finnes også på helium, og de ligger etter alle de vanlige.
export const ANTALL_LAGLYDER = LAGLYD.length * 2;

// ---------- vertens egne laglyder ----------
const EGEN_MAKS = 4; // sekunder, så en lang fil ikke kjører over resten av quizen
const egne = new Map();
const spiller = new Set();
const SAMTIDIG = 6; // svarer mange på en gang, viker den eldste lyden for den nye, så alle får høre sin
let runde = 0;
// Stanser egne laglyder, også de som ikke er ferdig hentet, så de ikke spilles oppå hverandre når lagene prøver seg fram.
export function stans() {
  runde++;
  spiller.forEach((k) => k.stop());
}
function hentEgen(fil) {
  if (!egne.has(fil)) {
    egne.set(fil, fetch(`/team_sounds/${encodeURIComponent(fil)}`)
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((buffer) => ({ buffer, ...maal(buffer) }))
      .catch((e) => {
        egne.delete(fil); // prøv igjen neste gang
        console.warn(`Får ikke spilt ${fil}:`, e);
      }));
  }
  return egne.get(fil);
}

// Finner hvor lyden begynner, og hvor mye den må skrus opp eller ned for å passe med de andre.
function maal(buffer) {
  const d = buffer.getChannelData(0);
  const bit = Math.round(buffer.sampleRate / 50);
  const styrker = [];
  for (let i = 0; i < d.length; i += bit) {
    let sum = 0;
    const slutt = Math.min(i + bit, d.length);
    for (let j = i; j < slutt; j++) sum += d[j] * d[j];
    styrker.push(sum / bit);
  }
  const start = Math.max(0, styrker.findIndex((x) => x > 1e-5));
  let sterkest = 0;
  const topp = d.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
  for (let i = 0; i < styrker.length; i++) sterkest = Math.max(sterkest, styrker.slice(i, i + 20).reduce((a, b) => a + b, 0) / 20);
  return { start: start / 50, volum: Math.min(8, 0.22 / Math.sqrt(sterkest || 1), 0.8 / (topp || 1)) };
}

async function spillEgen(fil) {
  const min = runde;
  const lyd = await hentEgen(fil);
  if (!lyd || !paa || min !== runde) return;
  const varighet = Math.min(EGEN_MAKS, lyd.buffer.duration - lyd.start);
  const t = ctx.currentTime;
  const k = ctx.createBufferSource();
  const g = ctx.createGain();
  k.buffer = lyd.buffer;
  g.gain.setValueAtTime(lyd.volum, t);
  g.gain.setValueAtTime(lyd.volum, t + varighet * 0.9);
  g.gain.linearRampToValueAtTime(0, t + varighet);
  k.connect(g).connect(ut);
  if (spiller.size >= SAMTIDIG) { const eldst = spiller.values().next().value; spiller.delete(eldst); eldst.stop(); }
  k.start(t, lyd.start, varighet);
  spiller.add(k);
  k.onended = () => spiller.delete(k);
  demp(varighet);
}

const LYDER = {
  lag(nr) {
    if (typeof nr === 'string') return void spillEgen(nr);
    const grunn = LAGLYD.length;
    LAGLYD[nr % grunn](nr < grunn ? 1 : 1.6);
  },
  riktig() {
    // Luftsirene: tre sure sager oppå hverandre, med de obligatoriske støtene.
    for (const [s, v] of [[0, 0.13], [0.17, 0.13], [0.34, 0.13], [0.51, 0.9]]) {
      for (const f of [466, 471, 587]) tone({ type: 'sawtooth', fra: f * 1.04, til: f * 0.97, start: s, varighet: v, styrke: 0.22, anslag: 0.02 });
    }
    for (let i = 0; i < 10; i++) bjelle(0.6 + i * 0.1, 1900 + Math.random() * 600);
  },
  feil() {
    [[311, 294], [294, 277], [277, 262], [262, 175]].forEach(([fra, til], i) => {
      const siste = i === 3;
      const o = tone({ type: 'sawtooth', fra, til, start: i * 0.32, varighet: siste ? 1.1 : 0.3, styrke: 0.6, anslag: 0.04 });
      const lfo = ctx.createOscillator();
      const dybde = ctx.createGain();
      lfo.frequency.value = 7;
      dybde.gain.value = siste ? 14 : 4;
      lfo.connect(dybde).connect(o.frequency);
      lfo.start();
      lfo.stop(ctx.currentTime + 3);
    });
  },
  ingen() {
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) tone({ type: 'triangle', fra: 4300, til: 4500, start: k * 0.65 + i * 0.055, varighet: 0.045, styrke: 0.6 });
  },
  bjeller() {
    for (let i = 0; i < 8; i++) bjelle(i * 0.14 + (i % 2) * 0.04);
  },
  tikk() {
    tone({ type: 'square', fra: 900, varighet: 0.05, styrke: 0.35 });
  },
};

export function spill(navn, ...arg) {
  if (!paa || ctx?.state !== 'running') return;
  if (navn !== 'tikk') demp(navn === 'lag' ? 1.3 : 1.8);
  LYDER[navn]?.(...arg);
}
