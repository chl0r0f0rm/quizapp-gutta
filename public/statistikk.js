// Statistikken: summer fra alle rommene. Hva som telles, og når, står i lib/statistikk.mjs.
import { settTema } from '/tema.js';
import { valgtTema } from '/valgttema.js';
import { trygg } from '/strom.js';
import { ord } from '/ord.js';
import { FORMNAVN } from '/moduser.js';

settTema(valgtTema);
const $ = (id) => document.getElementById(id);
const tall = (n) => n.toLocaleString('nb-NO');
const antall = (n, en, flere) => `${tall(n)} ${n === 1 ? en : flere}`;
const prosent = (del, av) => (av ? `${Math.round((100 * del) / av)} %` : '–');
const FAA_KATEGORIER = 10;
const SIDE = 50; // spørsmål om gangen
const NOK_SVAR = 5; // med færre svar sier andelen riktige lite om hvor vanskelig spørsmålet er

// navn er overskriften over tallet når tabellen blir til kort på mobilen.
const celle = (innhold, navn) => `<td${navn ? ` data-navn="${navn}"` : ''}>${innhold}</td>`;
const rad = (navn, ...celler) => `<tr><th scope="row">${navn}</th>${celler.join('')}</tr>`;
const soyle = (n, maks) => `<span class="soyle"><i style="width:${maks ? (100 * n) / maks : 0}%"></i></span><b>${tall(n)}</b>`;
const fyll = (id, rader) => { $(id).tBodies[0].innerHTML = rader.join(''); };
const storst = (liste, felt) => Math.max(0, ...liste.map((x) => x[felt]));
// Hvem i rommet og Tegn og gjett har ikke vanlige spørsmål.
const RUNDER = { hvem: ['påstand', 'påstander'], tegn: ['tegning', 'tegninger'] };

function vis(d) {
  const siden = d.siden && new Date(d.siden).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
  $('siden').textContent = siden ? `Summen av alle quizene siden ${siden}.` : 'Ingen rom er laget ennå. Tallene kommer når noen begynner å spille.';
  $('tall').innerHTML = [['Quizrom laget', d.rom], ['Quizer spilt', d.quiz], ['Deltakere', d.deltakere], ['Spørsmål spilt', d.sporsmal]]
    .map(([navn, n]) => `<div><dt>${navn}</dt><dd>${tall(n)}</dd></div>`).join('');
  $('ellers').textContent = d.quiz ? `${prosent(d.ferdig, d.quiz)} av quizene ble spilt ferdig, med ${(d.deltakere / d.quiz).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} deltakere i snitt. ${d.svar ? `Det er levert ${antall(d.svar, 'svar', 'svar')}, og ${prosent(d.riktige, d.svar)} av dem var riktige.` : ''}` : '';

  fyll('former', d.former.map((f) => rad(trygg(ord(FORMNAVN[f.form])),
    celle(tall(f.quiz), 'Quizer'), celle(tall(f.ferdig), 'Spilt ferdig'), celle(tall(f.deltakere), 'Deltakere'), celle(tall(f.flest), 'Flest i én quiz'),
    celle(RUNDER[f.form] ? antall(f.runder, ...RUNDER[f.form]) : tall(f.sporsmal), 'Spørsmål'))));

  const maaneder = d.maaneder.slice(-12).reverse();
  const flestQuizer = storst(maaneder, 'quiz');
  const maanedsnavn = (m) => { const t = new Date(`${m}-15T12:00`).toLocaleDateString('nb-NO', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
  fyll('maaneder', maaneder.map((m) => rad(maanedsnavn(m.maaned), celle(soyle(m.quiz, flestQuizer), 'Quizer'), celle(tall(m.rom), 'Rom'), celle(tall(m.deltakere), 'Deltakere'), celle(tall(m.sporsmal), 'Spørsmål'))));

  const temaer = d.temaer.toSorted((a, b) => b.quiz - a.quiz);
  fyll('pertema', temaer.map((t) => rad(trygg(t.navn), celle(soyle(t.quiz, storst(temaer, 'quiz'))))));

  visKategorier(d);
  visSporsmal(d);
  // Før den første quizen er det bare nuller å vise.
  for (const tabell of document.querySelectorAll('table')) tabell.closest('section').hidden = !d.quiz;
  $('innhold').hidden = false;
}

function visKategorier({ kategorier, spilte }) {
  const alleSporsmal = kategorier.reduce((n, k) => n + k.antall, 0);
  const uspilte = kategorier.filter((k) => !k.ganger).length;
  $('omkategorier').textContent = `${tall(spilte.length)} av ${tall(alleSporsmal)} spørsmål er brukt minst én gang.${spilte.length && uspilte ? ` ${antall(uspilte, 'kategori', 'kategorier')} har ikke vært med ennå.` : ''}`;
  const sortert = kategorier.toSorted((a, b) => b.ganger - a.ganger || a.navn.localeCompare(b.navn, 'nb'));
  const maks = storst(sortert, 'ganger');
  const tegn = (hvor) => fyll('kategorier', sortert.slice(0, hvor).map((k) => rad(trygg(k.navn), celle(soyle(k.ganger, maks)), celle(`${tall(k.spilt)} av ${tall(k.antall)}`))));
  tegn(FAA_KATEGORIER);
  $('alle').hidden = sortert.length <= FAA_KATEGORIER;
  $('alle').addEventListener('click', () => { tegn(Infinity); $('alle').hidden = true; }, { once: true });
}

function visSporsmal({ spilte, egne }) {
  $('omsporsmal').textContent = `Lista viser spørsmålene som har vært med i en quiz.${egne ? ` I tillegg er det spilt ${antall(egne, 'eget spørsmål', 'egne spørsmål')}, som bare telles samlet.` : ''}`;
  for (const id of ['filter', 'treff', 'sporsmal']) $(id).hidden = !spilte.length;
  if (!spilte.length) { $('omsporsmal').textContent += ' Den er tom til den første quizen er spilt.'; return; }
  for (const navn of [...new Set(spilte.map((s) => s.kategori))].sort((a, b) => a.localeCompare(b, 'nb'))) $('velgkategori').add(new Option(navn, navn));

  const andel = (s) => s.riktige / s.svar;
  const orden = {
    mest: (a, b) => b.ganger - a.ganger,
    minst: (a, b) => a.ganger - b.ganger,
    vanskelig: (a, b) => andel(a) - andel(b) || b.svar - a.svar,
    lett: (a, b) => andel(b) - andel(a) || b.svar - a.svar,
  };
  let vises = SIDE;
  const tegn = () => {
    const sok = $('sok').value.trim().toLocaleLowerCase('nb');
    const kategori = $('velgkategori').value;
    const rekkefolge = $('rekkefolge').value;
    const etterSvar = ['vanskelig', 'lett'].includes(rekkefolge);
    const treff = spilte
      .filter((s) => (!kategori || s.kategori === kategori) && s.tekst.toLocaleLowerCase('nb').includes(sok) && (!etterSvar || s.svar >= NOK_SVAR))
      .sort((a, b) => orden[rekkefolge](a, b) || a.tekst.localeCompare(b.tekst, 'nb'));
    $('treff').textContent = `${antall(treff.length, 'spørsmål', 'spørsmål')}${etterSvar ? ` med minst ${NOK_SVAR} svar` : ''}.`;
    fyll('sporsmal', treff.slice(0, vises).map((s) => rad(`${trygg(s.tekst)}<small>${trygg(s.kategori)}</small>`, celle(tall(s.ganger)), celle(`${prosent(s.riktige, s.svar)}<small>av ${tall(s.svar)}</small>`))));
    $('sporsmal').hidden = !treff.length;
    $('flere').hidden = treff.length <= vises;
  };
  for (const id of ['sok', 'velgkategori', 'rekkefolge']) $(id).addEventListener('input', () => { vises = SIDE; tegn(); });
  $('flere').addEventListener('click', () => { vises += SIDE; tegn(); });
  tegn();
}

try {
  const r = await fetch('/api/statistikk', { cache: 'no-store' });
  if (!r.ok) throw new Error();
  vis(await r.json());
} catch (e) {
  if (e.message) console.error(e);
  $('siden').textContent = 'Får ikke hentet tallene. Last siden på nytt om litt.';
}
