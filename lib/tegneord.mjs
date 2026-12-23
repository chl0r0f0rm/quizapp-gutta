// Ordene i Tegn og gjett. Tegneren får tre å velge mellom: ett lett, ett middels og ett vanskelig.
// Sesongordene er med når designet passer (se sesong i public/temaer.js).
const del = (s) => s.split(',').map((x) => x.trim());

export const TEGNEORD = {
  lett: del(`hus, bil, sol, katt, hund, fisk, blomst, eple, båt, sykkel, tre, hjerte, stjerne, måne, briller, hatt, sko, bok, klokke, ball,
    banan, is, pizza, edderkopp, slange, fugl, gris, kaktus, paraply, ballong, nøkkel, saks, seng, stol, dør, sky, regnbue, øye, nese, hånd,
    fot, tann, egg, ost, gulrot, kake, tog, fly, gitar, flagg, telt, sopp, hammer, gaffel, kniv, flaske, lyspære, trapp, snegle, hai`),
  middels: del(`elg, pingvin, sjiraff, elefant, blekksprut, skilpadde, krokodille, kenguru, vindmølle, fyrtårn, helikopter, ubåt, rakett, robot,
    spøkelse, trommesett, trekkspill, stige, gravemaskin, traktor, brannbil, tannbørste, toalett, badekar, dusj, støvsuger, vaskemaskin, brødrister, kaffekopp, pølse i brød,
    hamburger, popkorn, ananas, melkekartong, sovepose, fiskestang, kompass, ryggsekk, solbriller, slips, bart, hengekøye, fallskjerm, trampoline, dykker, pirat,
    ridder, prinsesse, tryllekunstner, frisør, lege, kokk, bakke, vulkan, øde øy, bro, foss, igloo, sandslott, fotballmål, bowling, hoppbakke,
    skateboard, svømmebasseng, bursdagskake, stearinlys, gravstein, tornado, lyn, parkeringsbot, bomstasjon, handlevogn, kjøleskap`),
  vanskelig: del(`skattefri, tømmermenn, fyllesyke, dårlig samvittighet, rundkjøring, nattbuss, heisekran, hjemmekontor, pappaperm, bilkø, strømregning, tyngdekraft, drømmejobb,
    kjærlighetssorg, hukommelsestap, hyttetur, dugnad, snøfreser, høydeskrekk, stillevogn, søvngjenger, nabokrangel, sjalusi, alenetid, panelovn, ostehøvel, brunost, matpakke, fjellvettregler,
    brannalarm, solnedgang, tidsmaskin, svart hull, dinosaur, ulykke, løgndetektor, bungeehopp, sirkus, karaoke, polonese, limbo, luftgitar, armbrytning, tautrekking,
    snorking, hikke, gåsehud, tannlege, rørlegger, Eiffeltårnet, Den kinesiske mur, nordlys, midnattssol, kongekrabbe, tørrfisk, akvarium, papirfly, sokker i sandaler`),
  jul: del(`juletre, nisse, julegave, reinsdyr, snømann, pepperkakehus, adventskrans, julekule, julestrømpe, kalkun, ribbe, lutefisk, slede, skorstein, misteltein,
    grøt, julebord, julestjerne, englespill, kvist, granbar, pakkekalender, snøballkrig, akebrett, akevitt`),
  paske: del(`påskeegg, påskehare, kylling, påskelilje, appelsin, kvikk lunsj, solvegg, skitur, hyttedass, solkrem, skistav, påskekrim, detektiv, kakao, bål,
    snøskred, termos, vafler, fugleunge, solbrenthet`),
};
