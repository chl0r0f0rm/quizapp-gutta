// Designene gamemaster kan velge mellom. Brukes både av serveren og av skjermene.
// Farger og skrifter ligger i temaer.css, reaksjonstekstene i lib/reaksjoner.mjs.
export const MAKS_QUIZNAVN = 30;

const FEST = ['rakett', 'ballong', 'discokule', 'pizza', 'robot', 'kaktus'];

export const TEMAER = {
  gutta: {
    navn: 'Jul med gutta',
    quiz: 'Julequiz for gutta', // navnet på quizen når gamemaster ikke har skrevet noe eget
    figurer: ['nisse', 'rein', 'juletre', 'lutefisk', 'pinnekjott', 'akevitt'],
    reaksjon: { feil: ['juletre', 'rein', 'lutefisk'], riktig: ['gris', 'nisse'], ingen: ['krekel'], sist: 'kull' },
    vinner: ['Julens geni', 'Julens genier'],
    tavle: 'Skammens tavle',
    glitter: ['#ffd500', '#39ff14', '#ff00a8', '#ffffff', '#e2001a', '#00e5ff'],
    sno: '#ffffff',
  },
  hytta: {
    navn: 'Hyttekos',
    quiz: 'Familiequiz på hytta',
    figurer: ['elg', 'rev', 'kakao', 'vaffel', 'vedkubbe', 'sokk'],
    reaksjon: { feil: ['elg', 'vedkubbe', 'sokk'], riktig: ['gris', 'rev', 'vaffel'], ingen: ['krekel'], sist: 'sokk' },
    vinner: ['Hyttas klokeste', 'Hyttas klokeste'],
    tavle: 'Stillingen ved peisen',
    glitter: ['#e3a72f', '#b23a26', '#fff6e0', '#5f8547', '#f0c98a'],
    sno: '#ffffff',
  },
  nyttar: {
    navn: 'Nyttårsfest',
    quiz: 'Den store nyttårsquizen',
    figurer: FEST,
    reaksjon: { feil: ['kaktus', 'pizza', 'robot'], riktig: ['gris', 'rakett', 'discokule'], ingen: ['krekel'], sist: 'ballong' },
    vinner: ['Årets geni', 'Årets genier'],
    tavle: 'Hvem leder festen?',
    glitter: ['#f2c14e', '#fff1c4', '#ffffff', '#ff5d8f', '#7df0c8'],
    sno: '#f2c14e',
  },
  show: {
    navn: 'Quizshow',
    quiz: 'Den store quizkvelden',
    figurer: FEST,
    reaksjon: { feil: ['robot', 'kaktus', 'pizza'], riktig: ['gris', 'discokule', 'rakett'], ingen: ['krekel'], sist: 'kaktus' },
    vinner: ['Kveldens mester', 'Kveldens mestere'],
    tavle: 'Poengtavla',
    glitter: ['#f4772e', '#f7c548', '#fff3d6', '#1d9a94', '#c0390f'],
    sno: null,
  },
  paske: {
    navn: 'Påskekos',
    quiz: 'Den store påskequizen',
    sesong: 'paske',
    figurer: ['hare', 'kylling', 'egg', 'appelsin', 'lam', 'paskelilje'],
    reaksjon: { feil: ['lam', 'egg', 'appelsin'], riktig: ['gris', 'kylling', 'hare'], ingen: ['krekel'], sist: 'appelsin' },
    vinner: ['Påskens geni', 'Påskens genier'],
    tavle: 'Hvem har flest egg?',
    glitter: ['#ffe14d', '#b78bff', '#7fe0c3', '#ff9ac1', '#ffffff'],
    sno: '#fff6a8',
  },
  // Nedtonet, til samlinger på jobben. Uten sesong er det bare de vanlige kategoriene som er med.
  jobb: {
    navn: 'Samling',
    quiz: 'Kveldens quiz',
    sesong: 'ingen',
    rolig: true, // rett skrift i stedet for WordArt, og mindre konfetti
    figurer: ['kaffe', 'lyspaere', 'blyant', 'kompass', 'plante', 'paraply'],
    bytt: { gris: 'pokal', krekel: 'kaffe' }, // figurene de andre designene deler
    reaksjon: { feil: ['blyant', 'kompass'], riktig: ['pokal', 'lyspaere'], ingen: ['kaffe'], sist: 'paraply' },
    vinner: ['Kveldens vinner', 'Kveldens vinnere'],
    tavle: 'Stillingen',
    glitter: ['#d9a441', '#f4f1e8', '#7fb0a4', '#9fb8c8'],
    sno: null,
  },
};

// Kategorier merket "vanlig" passer alltid. Resten hører til en sesong: jul når ikke noe annet står.
export const passer = (kategori, tema) => !!kategori.vanlig || (kategori.sesong ?? 'jul') === (TEMAER[tema].sesong ?? 'jul');

// Så mange av kategoriene i en runde er vanlig quiz når gamemaster ikke har valgt noe annet.
export const vanligeAv = (antall) => Math.ceil(antall / 3);

export const FORSTE_TEMA = 'gutta';

// Deler navnet på to linjer som er omtrent like lange.
export function delNavn(navn) {
  const ord = navn.split(' ');
  let best = [navn];
  let skjevhet = Infinity;
  for (let i = 1; i < ord.length; i++) {
    const to = [ord.slice(0, i).join(' '), ord.slice(i).join(' ')];
    const d = Math.abs(to[0].length - to[1].length);
    if (d < skjevhet) { best = to; skjevhet = d; }
  }
  return best;
}
