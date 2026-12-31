# Kvisster

Trenger bare Node.js (nodejs.org). Ingenting annet skal installeres.

## Sånn starter du

1. Dobbeltklikk `start.cmd`. Forsiden åpner seg. Velg tema og trykk **Lag et rom**, så er du gamemaster. La det svarte vinduet stå åpent hele kvelden.
2. Koble laptopen til TV-en med HDMI, og velg «Utvid» (Windows + P).
3. Trykk **Åpne storskjermen**, dra vinduet over på TV-en og klikk én gang i det. Da får du fullskjerm og lov til å spille lyd.
4. Trykk **Lyd på TV** i gamemaster. Lyden og musikken er av til du gjør det.
5. Spillerne skanner QR-koden på TV-en, skriver navn og velger lyd på mobilen. Lyden kan byttes helt til quizen starter.
6. Skriv navnet på quizen.
7. Trykk start. `Mellomrom` går videre, `M` slår lyden av og på.

Hold gamemaster-vinduet for deg selv, for der står fasiten.
Hele oppsettet er forklart steg for steg på `/veiledning`. Du finner den også under **Hjelp** hos gamemaster.

## Rom

Hver quiz har sitt eget rom med en kode, for eksempel `ELG7`. Flere kan kjøre hver sin quiz samtidig uten å merke noe til hverandre.

- Nettleseren som lager rommet, er gamemaster. Du trenger ingen kode, og siden kan lastes på nytt.
- Rommet stenges når du trykker **Steng rommet** i lobbyen, eller av seg selv etter 12 timer. Er en quiz i gang da, får dere spille den ferdig, men aldri lenger enn 24 timer.
- Alle som har adressen til siden, kan lage rom. De ser ikke dine.
- Levetiden ligger i `lib/rom.mjs`.

## De tre skjermene

| Hvem | Adresse |
|---|---|
| Alle | `http://localhost:3000`, der du lager eller går inn i et rom |
| Gamemaster på laptopen | `/gm?rom=ELG7` |
| Storskjerm på TV-en | `/tv`, og så romkoden |
| Deltakere på mobilen | QR-koden på TV-en, eller `/ELG7` |

Mobilen kan holdes stående eller liggende. Liggende får svarene to kolonner, som på TV-en.
Har noen låst rotasjonen på telefonen, trykker de **Snu**.

## Hvor mange kan være med?

Klassisk quiz og Siste spiller står tar opptil 60 spillere eller lag. De andre spillformene tar opptil 30.
Lobbyen tar imot 60. Er dere for mange til spillformen du har valgt, sier gamemaster-siden fra. Grensene ligger i `public/moduser.js`.
Kjører du quizen på laptopen, må ruteren også klare så mange mobiler på en gang.

## Navn og tema

Temaet velges på forsiden, før du lager rommet. Rommet, storskjermen, mobilene, spillereglene og veiledningen følger det. Nettleseren husker temaet til neste gang når du har sagt ja til lagring. Uten et ja følger det med så lenge siden er åpen.

Mens en side lastes, vises bare bakgrunnen i temaet. Derfor står temaet i adressen til sidene, for eksempel `/gm?rom=ELG7&tema=hytta`, og `public/forst.js` leser det før noe tegnes. Den som skanner QR-koden, ser en mørk skjerm til temaet er hentet.

Temaet **Samling** er nedtonet og laget for jobben. Der ligger nedtellingen langs hele bunnen av storskjermen, og bare de vanlige kategoriene er med.

Du velger mellom Jul med gutta, Hyttekos, Nyttårsfest, Quizshow, Påskekos og Samling.
Bytter du i lobbyen, bytter alle skjermene med en gang. Skriver du ikke noe navn, brukes det som hører til temaet.
Påskekos trekker påskespørsmål, de andre trekker julespørsmål. De vanlige quizkategoriene er med i alle.
Ved siden av navnet velger du om deltakerne er **Spillere** eller **Lag**. Det styrer ordene på alle skjermene og i spillereglene.
Nede til høyre velger du hvor mange av kategoriene som skal være **Vanlig quiz**, fra ingen til alle.

## Nedtellinger

Under spillformene hos gamemaster står nedtellingene for den formen du har valgt, i sekunder.
Du kan for eksempel bestemme når svarknappene åpner, hvor fort ordene kommer i Jeopardy, og hvor lang tid spillerne får til å svare, buzze, skrive og tegne.
Tidene gjelder fra neste start. Nettleseren husker dem for hver spillform, og **Vanlige tider** setter dem tilbake.
Grensene og de vanlige tidene ligger i `public/tider.js`.

## Quiz uten gamemaster

Klassisk quiz kan gå av seg selv. Sett **Gamemaster** til **Automatisk** ved siden av spillformene, og start. Vanlig er **Manuell**, der du trykker deg videre.
Fasiten vises i 12 sekunder og poengtavla i 8, og så går quizen videre til vinneren er kåret. Tidene endrer du sammen med de andre nedtellingene.
Du kan lukke gamemaster-siden etter start. Lar du den stå, er fasiten skjult til alle har svart, så du kan være med og spille.
Du kan bytte nede til høyre midt i quizen, for eksempel til **Manuell** når dere vil ta en pause.

## Når noe går galt

Skjermene merker selv at de har mistet kontakten, og henter seg inn igjen i løpet av noen sekunder. Du skal ikke trenge å laste sidene på nytt.
En spiller som mister nettet et øyeblikk, får svare likevel. Etter åtte sekunder venter ikke de andre lenger.

Ble et spørsmål ødelagt, trykker du **Spill på nytt** nede til venstre hos gamemaster. Du kan ta det siste spørsmålet om igjen, eller gå tilbake til det før.
Poeng, liv og ruter settes tilbake til slik de var før spørsmålet, og alle får et nytt spørsmål i samme kategori.

## Jeopardy

Velg **Jeopardy** hos gamemaster før start. Da spiller dere på et brett med fem spørsmål i hver kategori, fra 100 til 500 poeng.

1. Spilleren som har tur, velger rute på mobilen. Hvem som begynner, trekkes.
2. Spørsmålet kommer ord for ord på storskjermen, og buzzeren er åpen fra første ord. Buzzer noen, stopper spørsmålet, og førstemann får svare. Er svaret feil eller tida ute, fortsetter det der det stoppet. Svaralternativene kommer på storskjermen når hele spørsmålet er vist.
3. Riktig svar gir poengene på ruta, og spilleren velger neste. Feil svar trekker like mange, og de andre får prøve.

Før start velger du om spillerne skal få **fire alternativer** eller **skrive svaret selv**. Skriver de selv, godkjenner du svaret.
Sier de svaret høyt, kan du dømme før de har skrevet ferdig. Slider-spørsmål er ikke med.
Poengene på ruta kommer fra `niva` (1 til 5) i `sporsmal.json`. For egne spørsmål velger du det i skjemaet.

## Bondesjakk

Velg **Bondesjakk** hos gamemaster før start. Hver rute på brettet er en kategori.

Du velger størrelsen på brettet før start:

- **3 × 3** passer best for to.
- **4 × 4** passer best for tre til fire.
- **5 × 5** passer best for fem eller flere, og tar gjerne 20 til 30 spørsmål.

På de to største kan du også velge at det må være **fire på rad**. Er dere flere enn tre, blir det da sjelden noen som får det til, og flest ruter avgjør.

1. Turen går på rundgang. Spilleren som har tur, velger rute på mobilen og svarer først.
2. Riktig svar tar ruta. Feil svar åpner buzzeren for de andre, og den som svarer riktig, stjeler ruta.
3. Tar ingen ruta, står den ledig med et nytt spørsmål neste gang.
4. Tre på rad (eller fire, hvis du har valgt det) vannrett, loddrett eller på skrå vinner. Blir brettet fullt, vinner den med flest ruter.

Hver rute gir 100 poeng, og den som får nok på rad, får så mye ekstra at ingen kan gå forbi. Svarformen velges før start, som i Jeopardy.

## Siste spiller står

En vanlig quiz der feil svar koster et liv. Dere må være minst to spillere. Velg fra ett til fem liv før start, tre er vanlig.

- Ikke noe svar koster også et liv. Ville alle røket ut samtidig, mister ingen noe.
- For hvert femte spørsmål blir tida til å svare kortere.
- Spillere uten liv blir spøkelser. De kan plage én spiller per spørsmål, og da blir den mobilen vanskelig å lese i noen sekunder.
- Du kan gi og ta liv med **+1** og **−1** ved navnet.

## Hvem i rommet?

TV-en spør for eksempel hvem som ville overlevd kortest på en øde øy, og alle stemmer på en av spillerne.
De som stemmer som flertallet, får 100 poeng. Krever tre spillere.
Påstandene ligger øverst i `lib/hvem.mjs`.

## Tegn og gjett

Én spiller velger ett av tre ord og tegner på mobilen. Tegningen vises på TV-en mens den blir til, og de andre gjetter på mobilen.
Raske gjett gir mest, fra 150 ned til 50 poeng, etter samme kurve som i vanlig quiz. Tegneren får 50 for hver som klarer det, men høyst 200. Krever to spillere.

- Små skrivefeil og bøyde ord godtas. Du ser alle gjettene og kan trykke **Godkjenn** når et er godt nok.
- Alle tegner like mange ganger. Før start velger du én, to eller tre.
- Ordene ligger i `lib/tegneord.mjs`.

## Spilleregler

Trykk **Spilleregler** hos gamemaster, eller åpne `/regler`. Siden forklarer alle spillformene med tegninger. Den viser ingen fasit, så den kan vises på TV-en eller sendes til spillerne.

Bløffen er tatt ut av valgene og reglene, men koden ligger der. Vil du ha den tilbake, fjerner du kommentartegnene rundt Bløffen i `public/gm.html` og `public/regler.html`, og `skjult: true` i `public/regler.js`.

## Se gjennom spørsmålene

Trykk **Alle spørsmål** hos gamemaster. Der ligger alle kategoriene med spørsmål, svar og fasit, og du kan søke.
Siden åpner seg i en egen fane, og bare gamemaster får se den. Ikke vis den på TV-en.

## Statistikk

Trykk **Statistikk** nederst på forsiden, eller åpne `/statistikk`. Der står det hvor mange rom som er laget, hvor mange quizer og deltakere det har vært i hver spillform, og hvor mange spørsmål som er spilt. Du kan også se quizer per måned, temaene, kategoriene, og hvor ofte og hvor godt hvert spørsmål er besvart.

- Alle med adressen kan åpne siden. Den viser ingen fasit.
- Bare summer lagres, aldri navn, romkoder eller hvem som svarte hva. Egne spørsmål telles samlet, uten teksten.
- En quiz teller fra den første fasiten er vist. Et spørsmål teller hver gang fasiten vises.
- Tellingen begynte med v2.11. Det som ble spilt før det, finnes ikke noe sted.
- På Cloudflare blir tallene liggende når en ny versjon legges ut. På laptopen ligger de i `statistikk.json`, i samme mappe som de egne spørsmålene. De to stedene deler ikke tall.
- Lager du et rom for å prøve noe på nett, kan `vertsid` begynne med `prove-`. Da telles det ikke.
- Hva som telles, står i `lib/statistikk.mjs` og i `tell()` i `lib/spill.mjs`.

## Egne spørsmål

Trykk **Egne spørsmål** hos gamemaster. Du kan lage spørsmål med fire svar, eller slider der spillerne gjetter et tall.
Nye spørsmål kommer med først i neste runde, så lenge kategorien passer til temaet.
På Cloudflare hører de til nettleseren du lagde dem i, og følger med til neste rom du lager der. Andre ser dem ikke. På laptopen ligger de i `egne-sporsmal.json`.
De to stedene deler ikke spørsmål, så legg dem inn der du skal spille.

## Egne quizer

I lobbyen hos gamemaster står ruta **Egne quizer** under deltakerlisten. Trykk **Lag egen quiz** for å velge kategoriene selv. Dra dem over til høyre i den rekkefølgen du vil ha dem, gi quizen et navn og lagre. Du kan også trykke på kategoriene og flytte dem med pilene.
Før start trykker du på quizen dere skal spille, i den samme ruta. Trykker du på den en gang til, eller velger ingen, trekkes kategoriene tilfeldig. Du endrer og sletter quizene i vinduet bak **Lag egen quiz**.

- **Klassisk quiz:** Alle kategoriene er med, i din rekkefølge. Spørsmålene i hver kategori trekkes fortsatt tilfeldig.
- **Jeopardy:** De 6 første kategoriene kommer på brettet. Quizen trenger minst 2.
- **Bondesjakk:** Ruta øverst til venstre får den første kategorien. Quizen trenger minst 9, eller 16 og 25 for de større brettene.

Quizene ligger bare i nettleseren du lagde dem i.

## Lagring i nettleseren

Første gang noen åpner gamemaster, spør siden om den kan lagre i nettleseren (samme regler som for cookies). Et ja gjelder temaet, egne quizer, tider og innstillinger. Et nei sletter dem, og da gjelder valgene til siden lukkes. Svaret endres nederst i vinduet der du lager egne quizer.
Nøklene til rommene lagres uansett, for uten dem kan ingen styre quizen. Deltakerne får ikke spørsmålet. Mobilen husker bare det som trengs for å komme inn igjen, og om skjermen skal snus.

## Poeng

Riktig svar gir alltid 50 poeng, og opptil 100 tidspoeng oppå. Tidspoengene faller fort de første sekundene og flater så ut: med 20 sekunder svartid er et riktig svar verdt 150 med en gang, rundt 95 etter fire sekunder og 65 etter åtte. Feil svar gir 0.

Streak: Det tredje riktige svaret på rad gir 10 ekstra poeng, det fjerde 20 og så videre, opp til 100 per spørsmål. Rekka ryker når spilleren svarer feil eller ikke svarer. Gjelder bare klassisk quiz.
På slider-spørsmål får de nærmeste mest, og den som er mer enn en femdel av skalaen unna, får 0.
Poengene vises først når fasiten kommer. Gamemaster kan gi eller ta 50 poeng.

## Hvis mobilene ikke kommer inn

- Laptop og mobiler må være på samme wifi, og ikke på gjestenett.
- Viser TV-en feil adresse, kan du velge en annen i gamemaster før start.
- Brannmuren på laptopen må slippe inn port 3000. På en jobb-laptop er det ofte IT som bestemmer det.
  Da er det enkleste å kopiere hele mappen til en privat maskin og starte den der.

## Legge quizen på Cloudflare

Da når mobilene quizen over internett, og brannmuren på laptopen spiller ingen rolle.

1. Gå til Workers på dash.cloudflare.com, opprett en ny Worker og velg å importere git-repoet.
2. Byggekommando: `node bygg.mjs`. Deploy-kommando: `npx wrangler deploy`. Navn: `quizapp-gutta`.
3. Når den er lagt ut, åpner du adressen du får, og trykker **Lag et rom**. Du trenger ingen Secret. Ligger det en `VERTSKODE` der fra før, kan den slettes.

- Hver gang du pusher til git, legges en ny versjon ut. Ikke gjør det midt i quizen, for da stenges alle rommene.
- Alle med adressen kan bli med og laste ned sangene og lydene.
- Hver sang kan være på høyst 25 MB.

## Endre innholdet

- **Musikk:** legg lydfiler (wav, mp3, m4a, ogg, flac) i mappen `musikk`. De spilles i alfabetisk rekkefølge og begynner forfra.
- **Spørsmål:** `sporsmal.json`. Hvert spørsmål har `riktig`, tre `feil` og en `fakta` som vises etterpå.
  `niva` er vanskelighetsgraden i Jeopardy. `kunValg` betyr at spørsmålet ikke gir mening uten alternativene.
  Slider-spørsmål har et tall som `riktig`, og `min`, `maks` og `enhet` i stedet for `feil`. `steg` bestemmer hvor store hoppene er.
- **Meme-tekster:** `lib/reaksjoner.mjs`
- **Hvem i rommet og tegneord:** `lib/hvem.mjs` og `lib/tegneord.mjs`
- **Temaer:** navn, figurer og tekster i `public/temaer.js`, farger og skrifter i `public/temaer.css`
- **Like mål i alle temaene:** et tema bytter farger, skrifter, hjørner og typen kant, men ikke kantbredder, linjehøyder eller avstander. `--ms` gjør brede skrifter mindre, og `holdPlass` i `public/tema.js` gir tekster og knapper plassen de trenger i det bredeste temaet. Da ligger siden stille når temaet byttes
- **Egne svarlyder:** legg lydfiler (wav, mp3, m4a, ogg, flac) i `team_sounds`.
  De blir Lyd 1, Lyd 2 og så videre, før de innebygde. Bare de fire første sekundene spilles.
- **Innebygde svarlyder:** `public/lyd.js`
- **Versjonsnummeret på forsiden:** `public/forside.html`. Øk det før hver opplasting.
- **Tid og poeng:** `REGLER` øverst i `lib/spill.mjs`

Start quizen på nytt etter at du har endret lyder, spørsmål, tekster eller regler. På Cloudflare: push endringen.
