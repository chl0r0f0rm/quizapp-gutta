import { trygg } from '/strom.js';
import { hent, lagre, lagringsvar } from '/lagring.js';

// Vinduet der gamemaster setter sammen egne quizer: velger kategorier, drar dem i rekkefølge og lagrer.
const $ = (id) => document.getElementById(id);
const LAGER = 'quiz-egne-quizer';
const FLEST = 25; // så mange kategorier tar det største brettet i Bondesjakk

const gyldig = (q) => q && typeof q.id === 'string' && typeof q.navn === 'string' && Array.isArray(q.kategorier) && q.kategorier.every((k) => typeof k === 'string');
const fraLager = () => { const l = hent(LAGER); return Array.isArray(l) ? l.filter(gyldig) : []; };

// vedEndring(id) kalles når listen er endret. id er den som nettopp ble lagret, eller null. Gir true når den kan brukes nå.
export function egneQuizer({ info, vedEndring, endreLagring }) {
  let quizer = fraLager();
  let utkast = nytt();
  let endret = false;

  function nytt() { return { id: null, navn: '', kategorier: [] }; }
  const melding = (tekst, feil = false) => { $('quizsvar').textContent = tekst; $('quizsvar').classList.toggle('feil', feil); };
  // Tar med det en annen fane kan ha lagret i mellomtida.
  const ferske = () => { const lagret = lagringsvar() === 'ja' ? fraLager() : []; return [...lagret, ...quizer.filter((q) => !lagret.some((x) => x.id === q.id))]; };
  const finnes = (navn) => info.kategorier.some((k) => k.navn === navn);

  // ---------- det som vises ----------
  const gruppe = (k) => (k.vanlig ? 'Vanlig quiz' : k.sesong === 'paske' ? 'Påske' : 'Jul');
  function tegnKategorier() {
    const sok = $('kategorisok').value.trim().toLocaleLowerCase('nb');
    const treff = info.kategorier.filter((k) => k.navn.toLocaleLowerCase('nb').includes(sok));
    const grupper = [...new Set(treff.map(gruppe))];
    $('alleliste').innerHTML = grupper.map((g) => `${grupper.length > 1 ? `<li class="gruppe">${g}</li>` : ''}${treff.filter((k) => gruppe(k) === g).map((k) => {
      const med = utkast.kategorier.includes(k.navn);
      return `<li><button type="button" data-dra="${trygg(k.navn)}" data-legg="${trygg(k.navn)}" ${med ? 'disabled' : ''}><span class="tak" aria-hidden="true">⠿</span><span class="navn">${trygg(k.navn)}</span><small>${med ? '✓ Med' : `${k.antall} spm.`}</small></button></li>`;
    }).join('')}`).join('') || '<li class="gruppe">Ingen treff</li>';
  }
  function tegnRekke() {
    const n = utkast.kategorier.length;
    $('quizrekke').innerHTML = utkast.kategorier.map((navn, i) => `<li data-dra="${trygg(navn)}" data-plass="${i}" class="${finnes(navn) ? '' : 'borte'}"><span class="tak" aria-hidden="true">⠿</span><b>${i + 1}</b><span class="navn">${trygg(navn)}${finnes(navn) ? '' : '<small>Finnes ikke lenger</small>'}</span><button type="button" data-flytt="-1" aria-label="Flytt ${trygg(navn)} opp" title="Flytt opp" ${i ? '' : 'disabled'}>↑</button><button type="button" data-flytt="1" aria-label="Flytt ${trygg(navn)} ned" title="Flytt ned" ${i < n - 1 ? '' : 'disabled'}>↓</button><button type="button" data-ta="1" class="ut" aria-label="Ta bort ${trygg(navn)}" title="Ta bort">×</button></li>`).join('');
    $('quiztom').hidden = n > 0;
    $('quizantall').textContent = n ? `(${n})` : '';
    // Hva quizen kan brukes til, så ingen blir overrasket når de skal starte.
    const paaBrett = info.kategorier.filter((k) => k.brett && utkast.kategorier.includes(k.navn)).length;
    const side = [5, 4, 3].find((s) => s * s <= paaBrett);
    $('quizpasser').textContent = !n ? '' : `Klassisk: ${n === 1 ? 'kategorien' : `alle ${n}`}. Jeopardy: ${paaBrett > 6 ? 'de 6 første' : paaBrett > 1 ? `${paaBrett} kategorier` : 'trenger minst 2'}. Bondesjakk: ${side ? (side * side === paaBrett ? `brett på ${side} × ${side}` : `de ${side * side} første`) : `trenger minst 9`}.`;
  }
  function tegnListe() {
    $('aapnequizer').textContent = `Egne quizer${quizer.length ? ` (${quizer.length})` : ''}`;
    $('quizliste').innerHTML = quizer.map((q) => `<button type="button" data-quiz="${trygg(q.id)}" aria-pressed="${q.id === utkast.id}">${trygg(q.navn)}</button>`).join('') + `<button type="button" data-quiz="" aria-pressed="${!utkast.id}">+ Ny quiz</button>`;
    $('slettquiz').hidden = !utkast.id;
    $('lagringsstatus').textContent = lagringsvar() === 'ja' ? 'Quizene lagres i denne nettleseren.' : 'Lagring er ikke godtatt, så quizene forsvinner når du lukker siden.';
  }
  function tegn() { tegnListe(); tegnKategorier(); tegnRekke(); }

  // ---------- endringer ----------
  function sett(kategorier) {
    if (kategorier.length > FLEST) return melding(`En quiz kan ha høyst ${FLEST} kategorier.`, true);
    if (kategorier.join('\n') !== utkast.kategorier.join('\n')) { utkast.kategorier = kategorier; endret = true; melding(''); }
    const rullet = [$('alleliste').scrollTop, $('quizrekke').scrollTop];
    tegnKategorier();
    tegnRekke();
    [$('alleliste').scrollTop, $('quizrekke').scrollTop] = rullet;
  }
  // Setter en kategori inn på en plass, enten den kommer utenfra eller fra et annet sted i rekka.
  const settInn = (navn, plass) => { const resten = utkast.kategorier.filter((k) => k !== navn); resten.splice(plass, 0, navn); sett(resten); };
  const taBort = (navn) => sett(utkast.kategorier.filter((k) => k !== navn));
  const kanForlate = () => !endret || confirm('Du har endringer som ikke er lagret. Gå videre uten å lagre?');
  function aapne(id) {
    const q = quizer.find((x) => x.id === id);
    utkast = q ? { ...q, kategorier: [...q.kategorier] } : nytt();
    endret = false;
    $('quizsettnavn').value = utkast.navn;
    melding('');
    tegn();
  }

  $('kategorisok').addEventListener('input', tegnKategorier);
  $('kategorisok').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); // ikke lagre fra søket
  $('quizsettnavn').addEventListener('input', () => { endret = true; });
  $('quizliste').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.quiz !== (utkast.id ?? '') && kanForlate()) aapne(b.dataset.quiz);
    else if (b && !b.dataset.quiz) $('quizsettnavn').focus();
  });
  $('alleliste').addEventListener('click', (e) => {
    const navn = e.target.closest('[data-legg]')?.dataset.legg;
    if (!navn || dratt) return;
    sett([...utkast.kategorier, navn]);
    $('quizrekke').scrollTop = $('quizrekke').scrollHeight;
  });
  $('quizrekke').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const { dra: navn, plass } = b?.closest('li')?.dataset ?? {};
    if (!navn) return;
    if (b.dataset.ta) return taBort(navn);
    const til = Number(plass) + Number(b.dataset.flytt);
    settInn(navn, til);
    // Samme knapp beholder fokus, så man kan trykke flere ganger med tastaturet.
    const rad = $('quizrekke').children[til];
    (rad.querySelector(`[data-flytt="${b.dataset.flytt}"]:not(:disabled)`) ?? rad.querySelector('[data-flytt]:not(:disabled)'))?.focus();
  });

  $('quizskjema').addEventListener('submit', (e) => {
    e.preventDefault();
    const navn = $('quizsettnavn').value.trim();
    if (!navn) return melding('Gi quizen et navn først.', true);
    if (!utkast.kategorier.length) return melding('Legg til minst én kategori.', true);
    quizer = ferske();
    if (quizer.some((q) => q.id !== utkast.id && q.navn.toLocaleLowerCase('nb') === navn.toLocaleLowerCase('nb'))) return melding('Du har allerede en quiz som heter det.', true);
    utkast = { id: utkast.id ?? crypto.randomUUID(), navn, kategorier: utkast.kategorier };
    const ferdig = { ...utkast, kategorier: [...utkast.kategorier] };
    quizer = quizer.some((q) => q.id === ferdig.id) ? quizer.map((q) => (q.id === ferdig.id ? ferdig : q)) : [...quizer, ferdig];
    const varig = lagre(LAGER, quizer);
    endret = false;
    tegnListe();
    const brukes = vedEndring(ferdig.id) ? 'Den er valgt til neste runde.' : 'Den passer ikke til spillformen du har valgt nå.';
    melding(varig ? `Lagret. ${brukes}` : `${brukes} ${lagringsvar() === 'ja' ? 'Nettleseren fikk ikke lagret den.' : 'Den forsvinner når du lukker siden.'}`, !varig && lagringsvar() === 'ja');
  });
  $('slettquiz').addEventListener('click', () => {
    if (!utkast.id || !confirm(`Slette quizen «${utkast.navn}»?`)) return;
    quizer = ferske().filter((q) => q.id !== utkast.id);
    lagre(LAGER, quizer);
    vedEndring(null);
    aapne('');
    melding('Slettet.');
  });

  // ---------- dra og slipp ----------
  // Mus kan dra hele raden. På berøringsskjerm drar man i håndtaket, så listene fortsatt kan rulles.
  let dra = null; // { navn, kilde, skygge, x, y, dx, dy, plass }
  let dratt = false; // slippet skal ikke også telle som et klikk
  const vindu = $('quizer');
  const maal = $('quizrekke');
  const inni = (el, x, y) => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  const merke = Object.assign(document.createElement('li'), { className: 'plass' });

  vindu.addEventListener('pointerdown', (e) => {
    const kilde = e.target.closest('[data-dra]');
    if (e.button || !kilde || kilde.disabled || dra) return;
    if (kilde.tagName === 'LI' && e.target.closest('button')) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.tak')) return;
    const r = kilde.getBoundingClientRect();
    dra = { navn: kilde.dataset.dra, kilde, id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, skygge: null, plass: null };
  });
  addEventListener('pointermove', (e) => {
    if (!dra || e.pointerId !== dra.id) return;
    dra.x = e.clientX;
    dra.y = e.clientY;
    if (!dra.skygge) {
      if (Math.hypot(dra.x - dra.startX, dra.y - dra.startY) < 6) return;
      const { width } = dra.kilde.getBoundingClientRect();
      dra.skygge = document.createElement('div');
      dra.skygge.className = 'skygge';
      dra.skygge.style.width = `${width}px`;
      dra.skygge.textContent = dra.navn;
      vindu.append(dra.skygge);
      dra.kilde.classList.add('dras');
      vindu.classList.add('drar');
      rull();
    }
    flytt();
  });
  function flytt() {
    dra.skygge.style.transform = `translate(${dra.x - dra.dx}px, ${dra.y - dra.dy}px)`;
    if (!inni($('quizdel'), dra.x, dra.y)) { dra.plass = null; merke.remove(); return; }
    const andre = [...maal.children].filter((li) => li !== merke && li !== dra.kilde);
    const plass = andre.filter((li) => { const r = li.getBoundingClientRect(); return r.top + r.height / 2 < dra.y; }).length;
    if (dra.plass === plass && merke.isConnected) return;
    dra.plass = plass;
    maal.insertBefore(merke, andre[plass] ?? null);
  }
  // Holder man nær kanten av rekka, ruller den.
  function rull() {
    if (!dra?.skygge) return;
    const r = maal.getBoundingClientRect();
    if (dra.plass !== null) {
      const fart = dra.y < r.top + 30 ? -8 : dra.y > r.bottom - 30 ? 8 : 0;
      if (fart) { const for_ = maal.scrollTop; maal.scrollTop += fart; if (maal.scrollTop !== for_) flytt(); }
    }
    requestAnimationFrame(rull);
  }
  function slipp(fullfor) {
    if (!dra) return;
    const { navn, skygge, plass, kilde, x, y } = dra;
    dra = null;
    if (!skygge) return;
    skygge.remove();
    merke.remove();
    kilde.classList.remove('dras');
    vindu.classList.remove('drar');
    dratt = true;
    setTimeout(() => { dratt = false; });
    if (!fullfor) return;
    if (plass !== null) settInn(navn, plass);
    else if (inni($('alledel'), x, y) && utkast.kategorier.includes(navn)) taBort(navn); // dratt tilbake
  }
  addEventListener('pointerup', (e) => { if (dra && e.pointerId === dra.id) slipp(true); });
  addEventListener('pointercancel', (e) => { if (dra && e.pointerId === dra.id) slipp(false); });

  // ---------- åpne og lukke ----------
  vindu.addEventListener('cancel', (e) => {
    if (e.target !== vindu) return;
    if (dra?.skygge) { e.preventDefault(); slipp(false); } else if (!kanForlate()) e.preventDefault();
    else endret = false;
  });
  $('lukkquizer').addEventListener('click', () => { if (kanForlate()) { endret = false; vindu.close(); } });
  $('endrelagring').addEventListener('click', endreLagring);
  $('aapnequizer').hidden = false;
  tegnListe();

  return {
    alle: () => quizer,
    // id er quizen som er valgt til neste runde. Den åpnes først.
    vis: (id) => { $('kategorisok').value = ''; aapne(id); vindu.showModal(); },
    nyInfo: (ny) => { info = ny; if (vindu.open) tegn(); },
    // Kalles når gamemaster har svart på om nettleseren kan lagre. Det som er laget til nå, blir med.
    lagreAlt: () => { lagre(LAGER, quizer); tegnListe(); },
  };
}
