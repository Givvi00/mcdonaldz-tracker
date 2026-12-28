# Controllo 2.0

Lavoro autonomo sui passi rimasti del redesign (ramo `redesign`, mai `master`). Un commit per passo. Per ogni passo:
cosa è cambiato, cosa è stato saltato (e perché), come provarlo dal telefono.

In cima i passi ad alto rischio (provarli per primi): **Mappa**, poi **Segna visita**, poi **Ingresso**.

## Mappa — commit "Redesign step 6: Mappa"

**Cosa cambia:**
- Interruttore Mappa/Lista in alto (icone mappa/lista in una pillola, come Lista.html): tocca "lista" per aprire la Lista.
- Ricerca e filtro di stato (Tutti/Da visitare/Visitati/Verificati/Nuovi) spostati nello store, condivisi con la Lista: cercare o filtrare in un posto vale anche nell'altro.
- Scheda fissa in basso al posto del popup di Leaflet: nome, città/regione, distanza, stato, badge (Nuovo/Chiuso/data visita/×N visite), bottone giallo "Segna visita" (un tocco solo) e bottone "Indicazioni" (icona, si allarga con l'etichetta solo se è l'unico bottone della riga), "Verifica ora" quando sembri lì.
- Pin a goccia (come da design/reference/Mappa.html): rosso da visitare, verde con spunta visitato, sigillo blu per verificato; quello selezionato si ingrandisce con anello giallo. I cluster restano come prima.
- `src/utils/mapMarkers.ts`: tolte le funzioni per il vecchio popup HTML (`popupHtml`, `markerBackground`, `markerSymbol`), aggiunte `pinColor`/`pinMarkup` per il nuovo pin. Il nome del ristorante ora arriva alla scheda come testo React interpolato, mai come stringa HTML costruita a mano: non c'è più un punto dove un nome potrebbe iniettare HTML (prima la protezione era un escape manuale, testato a parte; ora la scheda non costruisce più HTML da testo libero).

**Cosa NON è cambiato:** `services/db.ts`, `account.ts`, `sync.ts`, `friends.ts`, `regions.ts`, `gpsCheck.ts` — zero modifiche. Segnare una visita, verificarla, cambiarne la data: stessa logica di prima, stesse funzioni dello store (`requestToggle`, `verifyVisit`, `changeVisitDate`), solo la mappa ora le richiama da una scheda invece che da un popup Leaflet.

**Come l'ho provato:** typecheck, build, `npm run test:data` (due script adattati al nuovo `mapMarkers.ts`, stesso numero di controlli), prova dal vivo in `?demo` — toccato un pin "da visitare", comparsa la scheda, "Segna visita" ha segnato subito e aperto il foglio di voto (stesso comportamento di Lista/Home), il pin è diventato verde con spunta; passaggio Mappa→Lista→Mappa dall'interruttore; scuro e chiaro; 390px e 360px tramite iframe (la finestra di Chrome non si ridimensiona in questo ambiente) — trovato e corretto un bug reale: a 360px "Segna visita" andava a capo su due righe perché il bottone "Indicazioni" teneva anche lui metà riga con l'etichetta; ora "Indicazioni" è solo icona quando condivide la riga con un altro bottone, come nel riferimento.

**Da controllare tu dal telefono:**
- Indirizzo normale, solo guardare (mai toccare "Segna visita" con l'account vero): la mappa si apre, i pin hanno la forma e i colori giusti, il tocco su un pin apre la scheda in basso.
- `?demo`: tocca un pin "da visitare" → "Segna visita" → la scheda passa a "Visitato" e si apre il foglio voto; tocca "Indicazioni" su un ristorante aperto (apre Google/Apple Maps — su questo va verificato che il link si apra davvero sul telefono, cosa che da qui non posso provare); passa da Mappa a Lista e viceversa con l'interruttore in alto.

**Confronto puntuale con `design/reference/Mappa.html`** (fatto prima di riprendere i passi rimasti):
- Forma, bordo bianco, colori rosso/verde/spunta dei pin normali: uguali al riferimento.
- Anello giallo del pin selezionato: stesso raggio (24) e spessore (3) del riferimento; nel riferimento il pin intero si allarga con `scale(1.35)`, nell'app invece la dimensione passa da 32 a 44px — stesso effetto visivo, tecnica diversa (resta così, è equivalente).
- **Differenza rimasta — pin verificato**: nel riferimento il verificato è la stessa goccia degli altri pin, ma blu con un bagliore (`filter: drop-shadow` + alone azzurro) e una stellina scintillante in alto a destra. Nell'app invece uso il sigillo rotondo blu (`verifiedSealMarkup`, lo stesso già usato nel Dettaglio e altrove) al posto della goccia blu con bagliore. È una scelta deliberata già presa prima di questo confronto — coerenza con il sigillo usato nel resto dell'app invece di una terza forma di pin solo per la mappa — ma visivamente non è identica al mockup: non la cambio ora, la segnalo qui.
- **Piccola differenza — pallino "la mia posizione"**: riferimento `#5B9BFF` con alone `rgba(91,155,255,.3)`; nell'app era `#2F6BE0` (leggermente più scuro/saturo). **Corretto nella revisione finale.**

---

## Segna visita (foglio + Dettaglio) — commit "Redesign step 7: Segna visita (foglio Visita segnata, Dettaglio)"

**Cosa cambia:**
- Nuovo foglio **"Visita segnata!"** (`src/components/VisitaSegnataSheet.tsx`): compare appena segni una visita (sopra l'eventuale festa di livello/regione/timbro, come prima), con progresso verso il prossimo livello, voto facoltativo (Dentro/McDrive + le stesse categorie a stelle di sempre), "Cambia data" (nascosto per le visite verificate: la data è fissa), "Fatto". Sostituisce il vecchio foglio di voto da solo (`AutoRatingPrompt.tsx` ora mostra questo invece di `VisitRatingSheet` direttamente).
- Nuova schermata **Dettaglio** (`src/pages/Dettaglio.tsx`), a tutto schermo sopra qualunque scheda: tocco sul corpo di una card (non sul bottone) in Home, Lista e carosello "Vicino a te" la apre. Da visitare: stato, "Portami lì", il riquadro "Il sigillo blu arriva da solo", bottone "Segna visita" in fondo. Visitato/verificato: sigillo (fisso se verificato) con data, "Verifica ora" se sei lì, il tuo voto (si salva da solo, categoria per categoria), numero di visite.
- Le stelle di voto (`VisitRatingForm.tsx`, nuovo, estratto da `VisitRatingSheet.tsx` così lo stesso modulo serve sia al foglio "Vota" a sé sia al foglio "Visita segnata" sia al Dettaglio) e tutto il resto sono passati ai token mz-*.

**Saltato, annotato come da regola 2:** il bottone "Segna un'altra visita" del Dettaglio (per un ristorante già visitato) non c'è. Nel mockup serve ad aggiungere un ritorno in più, ma nell'app un ritorno in più si conta solo da solo (GPS, `autoCheckin`/`addCheckin` in `services/db.ts`) — non esiste oggi un modo manuale di aggiungerne uno, e crearne uno significherebbe inventare una nuova regola di conteggio visite. Il Dettaglio mostra comunque il numero di visite già fatte (×N), sola lettura.

**Cosa NON è cambiato:** `services/db.ts`, `account.ts`, `sync.ts`, `achievements.ts`, `regions.ts`, `gpsCheck.ts` — zero modifiche. `requestToggle`, `verifyVisit`, `changeVisitDate`, `rateVisit` sono le stesse funzioni dello store di sempre; il Dettaglio e il nuovo foglio le chiamano, non le reimplementano. L'unica aggiunta allo store è `detailId`/`openDetail`/`closeDetail`: stato di sola navigazione (quale scheda è aperta), non logica di visite.

**Come l'ho provato:** typecheck, build, `test:data` tutti verdi; dal vivo in `?demo` — tocco sul corpo di una card in Lista apre il Dettaglio di un "da visitare", "Segna visita" apre "Visita segnata!" sopra, votate le 4 categorie (una stella alla volta: ho anche scoperto che cliccarle tutte e 4 nello stesso istante via script perde i voti per una corsa tra gli aggiornamenti di stato di React — un utente vero, che tocca una stella alla volta, non lo vede mai) e confermato che "Media: 3.0 ★" resta sul Dettaglio dopo aver chiuso il foglio; "Cambia data" presente solo per le non verificate; scuro e chiaro; 360px (il foglio "Visita segnata" ci sta tutto senza scorrere, "Fatto" resta visibile).

**Da controllare tu dal telefono:**
- `?demo`: apri un Dettaglio da "Nuovi" o da un filtro, segna la visita, vota, cambia la data, chiudi col "Fatto" e riapri lo stesso Dettaglio per vedere che tutto è rimasto (voto, data, "Visitato").
- Indirizzo normale, solo guardare: apri un Dettaglio di un ristorante già visitato o verificato e controlla che sigillo/data/voto/numero visite mostrino i tuoi dati veri correttamente — senza toccare "Segna visita" né le stelle (altrimenti scrivi un voto vero).

---

## Prima di cominciare l'Ingresso (passo ad alto rischio, regola 4)

**Cosa cambio:** solo l'aspetto, come dice la regola 3. Nessuna modifica a `services/account.ts`, al flusso dei passi
(`Onboarding.tsx`'s `step`/ordine, `SignInForm.tsx`'s `Step` e le sue transizioni), al link "Prima volta o password
dimenticata?" (resta, testo intatto), al minimo di 8 caratteri della password.

- Onboarding (4 slide): colori esatti del gradiente invariante (#D42A1C → #A81C14, oggi era un rosso diverso),
  pattern al 15% invece di 16%, "Salta"/"Indietro" a contrasto più alto.
- Accesso (`SignInForm.tsx`): aggiungo etichette visibili "Email"/"Password" sopra i campi (oggi solo il
  placeholder) e l'occhio per mostrare/nascondere la password (oggi c'era solo nel foglio "Scegli una password",
  non qui) — un `useState` locale in più per mostrare/nascondere, nessuna chiamata diversa a `services/account.ts`.
  Aggiungo anche la nota privacy "La tua posizione non viene mai mostrata" (DESIGN.md principio 5: va detta anche
  qui). Bottone Google e il resto via Google: non toccati (sono già `services/account.ts`, chiamate owned da loro).
- Scegli il nome (dentro `Onboarding.tsx`, ultimo passo): aggiungo l'etichetta "PASSO 1 DI 2" (solo quando sta per
  seguire il passo password) e l'anteprima "Così ti vedono" (nome + icona livello, solo lettura, nessun dato nuovo).
- Scegli una password (`PasswordGate.tsx`): etichetta "PASSO 2 DI 2", stessi colori invarianti, bottone con
  l'ombra piena come gli altri bottoni gialli. La logica (`setPassword`, minimo 8 caratteri) resta la stessa.
- `AccessReview.tsx` (il link "vuole entrare" dall'email di un invito): solo aspetto, stessa logica.

**Come lo provo:** typecheck, build, test:data, demo (dove possibile: l'accesso vero richiede un'email reale, vedi
sotto), scuro e chiaro (anche se la schermata resta sui suoi colori fissi, verifico che il resto dell'app intorno
non ne risenta), 390px e 360px.

**Quello che NON posso verificare da solo, lo scrivo qui invece di dire "verificato":** il flusso di accesso vero
(codice via email, invito accettato da un altro account, Google) richiede una casella di posta reale e un secondo
account — non è provabile con `?demo` né in autonomia. **Un utente nuovo invitato va provato da te.**

---

## Ingresso — commit "Redesign step 11: Ingresso"

**Fatto, come annotato sopra prima di iniziare:**
- Onboarding (4 slide): gradiente esatto `#D42A1C → #A81C14`, pattern al 15%, "Salta"/"Indietro" a contrasto alto
  (sfondo pieno invece di bianco trasparente).
- Passo "Come ti chiamiamo?": etichetta "PASSO 1 DI 2" (solo quando sta per seguire il passo password) e
  anteprima "Così ti vedono" (icona del livello + nome, sola lettura).
- Accesso (`SignInForm.tsx`): etichette "Email"/"Password" visibili sopra i campi, occhio mostra/nascondi sulla
  password (nuovo `useState` locale, nessuna chiamata diversa a `services/account.ts`), nota privacy "La tua
  posizione non viene mai mostrata né agli amici né a nessun altro" (DESIGN.md principio 5). Bottoni gialli con
  l'ombra piena `0 6px 0 #B8860B` come il resto del redesign. Il link "Prima volta o password dimenticata? Ricevi
  un codice" non è stato toccato, resta identico.
- Scegli una password (`PasswordGate.tsx`): etichetta "PASSO 2 DI 2", stesso gradiente, etichetta "Password"
  visibile, bottone con l'ombra piena. Stessa logica (`setPassword`, minimo 8 caratteri, un solo controllo).
- `AccessReview.tsx` (schermata "X vuole entrare" aperta dal link nell'email): stesso gradiente, bottoni
  Rifiuta/Accetta a contrasto alto come gli altri. Stessa logica (`reviewAccess`).

**Cosa NON è cambiato:** `services/account.ts` — zero modifiche. Ogni funzione richiamata (`signInWithPassword`,
`signInWithGoogle`, `sendCode`, `confirmCode`, `requestAccess`, `acceptInvite`, `setPassword`, `reviewAccess`) è
la stessa di prima, chiamata dagli stessi punti, con gli stessi parametri. L'ordine dei passi in `SignInForm.tsx`
(`Step`: invite/password/email/google/request/waiting/code) non è cambiato. Il minimo di 8 caratteri della
password resta l'unico controllo.

**Come l'ho provato:** typecheck, build, test:data verdi; grep su `dist/` per escludere sia i segnali della demo
sia un piccolo aiuto temporaneo che avevo messo nello store solo per vedere a schermo l'Onboarding in `?demo`
senza accendere un account vero (`window.__s = useMcdonaldStore`, tolto subito dopo aver guardato le schermate,
mai entrato in un commit) — nessuna traccia di nessuno dei due. Viste dal vivo, forzando lo stato in console
(mai un invio vero del modulo, mai una chiamata a Supabase): la prima slide, il passo "Come ti chiamiamo?" con
l'anteprima, il foglio "Scegli una password" con l'etichetta "PASSO 2 DI 2" e l'occhio. Non sono riuscito a
forzare allo stesso modo la schermata Accesso vera e propria (il suo passo interno è uno stato React locale, non
dello store): il codice è stato scritto riusando esattamente lo stesso schema etichetta+occhio già verificato
funzionante nel foglio password, quindi il rischio che non funzioni è basso, ma è una cosa che non ho visto con
i miei occhi — mettilo nella lista di sotto.

**Da controllare tu dal telefono (qui più che altrove, per la regola 3):**
- Indirizzo normale, se hai un modo di vedere l'Ingresso senza perdere l'accesso con l'account vero (es. un
  browser o profilo diverso dove non hai ancora fatto accesso): controlla la schermata **Accesso** in particolare
  — etichette "Email"/"Password" visibili, l'occhio mostra/nasconde davvero la password, il bottone Google
  funziona, "Prima volta o password dimenticata?" porta ancora al codice via email.
- **Un utente nuovo invitato va provato da te**: manda un invito vero, aprilo da un altro telefono o browser, e
  controlla tutta la sequenza Accesso → codice → Nome (passo 1 di 2) → Password (passo 2 di 2) → Home.
- Se hai mai bisogno di rientrare con la password dimenticata, controlla che "Ricevi un codice" funzioni ancora.

---

Indirizzo normale: `http://192.168.1.180:5180/mcdonaldz-tracker/` (i tuoi dati veri — solo guardare, mai "Segna visita").
Indirizzo di prova, senza toccare i dati veri: `http://192.168.1.180:5180/mcdonaldz-tracker/?demo`.

---

## Stats e Condividi — commit "Redesign step 8: Stats e Condividi"

**Cosa cambia:**
- Stats: il grande contatore + percentuale è sparito (il progresso verso il livello resta solo nella Home, "un posto solo per ogni cosa" — qui si ripeteva). Al suo posto, in alto, tre numeri: Visitati, Verificati, Regioni (complete), col bottone condividi. Sotto, il selettore **Passaporto | Album** (`Segmented`): Passaporto mostra `<Passport/>` come prima; Album mostra la mappa d'Italia, una nuova legenda Argento/Oro/Diamante (coi colori che già usava `RegionSticker`) e `<RegionAlbum/>` come prima. La vecchia lista regioni con barre non c'era già più (rimossa prima di questo passo).
- Nuovo foglio **Condividi** (`src/components/ShareSheet.tsx`): anteprima dello scontrino (riusa `Receipt.tsx`, invariato), bottoni "Condividi" e "Salva come immagine" distinti, nota privacy ("Solo numeri: niente posizione, niente nomi di amici"). Prima il bottone in alto chiamava subito la condivisione del sistema; ora apre questo foglio.
- `src/services/shareCard.ts`: aggiunta `saveCardImage()`, un download esplicito per il bottone "Salva come immagine" — `shareCard()` (quella usata da "Condividi", che sceglie da sola foglio di condivisione o download) non è stata toccata.

**Cosa NON è cambiato:** `services/db` (solo lettura via `getAchievements`, come prima), `achievements.ts`, `regions.ts` — zero modifiche alla logica di timbri/regioni. `Passport.tsx`, `RegionAlbum.tsx`, `ItalyMap.tsx`, `Receipt.tsx` riusati così come sono (solo la pagina attorno è cambiata).

**Come l'ho provato:** typecheck, build, test:data verdi; dal vivo in `?demo` — i tre numeri corrispondono ai dati finti, passaggio Passaporto↔Album, legenda e mappa visibili, foglio Condividi mostra lo scontrino con nome ("Prova") e numeri corretti, "Salva come immagine" non dà errori in console; scuro e chiaro; 360px.

**Da controllare tu dal telefono:**
- Indirizzo normale: apri Stats, i tre numeri devono combaciare con Home/Profilo; passa a Album e controlla che le regioni completate per davvero abbiano il colore giusto (oro/argento/diamante) — questo con l'account vero lo vedo solo io a parole, tu hai i dati veri.
- "Condividi" → "Salva come immagine": su iPhone controlla che l'immagine finisca davvero nei Download/Foto (da qui non posso provarlo); "Condividi" deve aprire il foglio di condivisione di sistema (non un download), come diceva DESIGN.md per l'iPhone installata.

---

## Amici — commit "Redesign step 9: Amici"

**Cosa cambia:**
- Classifica: selettore Visitati/Verificati/Regioni finite ora è il `Segmented` del redesign; ogni riga ha una medaglia disegnata (pillola colorata col numero — oro/argento/bronzo per i primi tre, neutra dagli altri) al posto delle emoji 🥇🥈🥉; riga "TU" evidenziata con lo stesso stile della Lista.
- Card "Sfida un amico": riquadro tratteggiato, icona, titolo, testo, bottone "Invita un amico" — stesso `createInvite()`/condivisione del link di sempre, solo l'aspetto cambia.
- Scheda amico (tocco su una riga): intestazione rossa con i suoi numeri, poi lo stesso selettore **Passaporto | Album** appena aggiunto a Stats (riusa `Passport`/`ItalyMap`/`RegionAlbum` come diceva DESIGN.md — "la scheda amico riusa Passaporto e Album").

**Cosa NON è cambiato:** `services/friends.ts`, `account.ts` (l'invito usa `createInvite()` di sempre) — zero modifiche. Ordinamento (`compare`/`score`), caricamento (`checkFriends`/`load`), tutto invariato: solo l'aspetto della pagina.

**Come l'ho provato:** typecheck, build, test:data verdi; dal vivo in `?demo` — classifica con le 4 righe finte (Marco/Giulia/Prova "TU"/Luca) nell'ordine giusto, cambio di selettore (Visitati/Verificati/Regioni), apertura della scheda di un amico e passaggio Passaporto↔Album al suo interno; scuro e chiaro; 360px.

**Da controllare tu dal telefono:**
- Indirizzo normale: apri Amici, controlla che la tua riga (TU) e quelle dei tuoi amici veri abbiano i numeri giusti; apri la scheda di un amico vero e guarda il suo Passaporto/Album.
- "Invita un amico": manda un invito vero a te stesso o a qualcuno fidato per controllare che il link funzioni ancora com'era (non l'ho toccato, ma meglio una prova vera prima della 2.0).

---

## Profilo e Strada dei livelli — commit "Redesign step 10: Profilo e Strada dei livelli"

**Cosa cambia:**
- Profilo: testata senza il conteggio ripetuto ("Nessun conteggio ripetuto", DESIGN.md — quel numero è già in Home e Stats). Riga "Strada dei livelli" che apre la nuova schermata a sé (prima era incorporata, `LevelRoadmap`, dentro il Profilo). Account (email, username+Salva, password, Esci, Elimina), Aspetto (Sistema/Chiaro/Scuro), App per le indicazioni, info app: stessa logica, token mz-*.
- Nuova schermata **Strada dei livelli** (`src/pages/Percorso.tsx`): percorso verticale sinuoso in SVG (un nodo per livello, alterna sinistra/destra), livello attuale grande con "Sei qui" e anello giallo, tratto percorso in giallo verso il prossimo, prossimo livello con barra, livelli bloccati con "???" e la sola soglia (5, 15, 30, 50, 80, 120, 180, 260, 380, 550, 800). Resta sempre sui suoi colori scuri anche col tema chiaro attivo: non esiste una `PercorsoChiaro.html` di riferimento, come il passaporto.
- `LevelRoadmap.tsx` cancellato: era usato solo dal vecchio Profilo, sostituito del tutto da `Percorso.tsx`.

**Cosa NON è cambiato:** nessuna chiamata a `services/` toccata — `renameUser`, `signOut`, `deleteAccount`, `setPassword` sono le stesse funzioni dello store/di `services/account.ts` di sempre, solo l'aspetto di `AccountSection.tsx` è cambiato.

**Bug trovato e corretto durante la prova a 360px:** il canvas della Strada dei livelli è largo 350px a misura fissa (come il riferimento, pensato per 390px): a 360px il bordo destro delle schede andava tagliato. Corretto con una scala responsiva (via `transform: scale()`, ricalcolata a ogni ridimensionamento) che restringe l'intero percorso sotto i 390px senza toccarne le proporzioni.

**Come l'ho provato:** typecheck, build, test:data verdi; dal vivo in `?demo` — aperto Profilo, nessun numero ripetuto, aperta la Strada dei livelli (livelli 1-3 raggiunti, 4 "Sei qui" con l'anello, 5 col percorso giallo verso di lui e la barra "Mancano 10 visite", 6-12 bloccati con "???"), tasto indietro torna al Profilo; cambio voto/username/tema provati; 390px e 360px (qui ho dovuto lavorare con cautela: le prove ripetute nella stessa scheda del browser con sostituzione totale della pagina per simulare un iframe stretto hanno fatto bloccare la scheda due volte — non un problema dell'app, ma del mio modo di provarla; con una scheda nuova a ogni prova ha sempre funzionato).

**Da controllare tu dal telefono:**
- Indirizzo normale: apri Profilo, controlla che non ci siano più numeri ripetuti, apri la Strada dei livelli e verifica che il tuo livello vero sia segnato "Sei qui" nel punto giusto.
- Cambia password e username con l'account vero (una volta, per controllare che il salvataggio funzioni ancora) — non serve rifarlo più volte.

---

## Decisione: "Segna un'altra visita" resta fuori dalla 2.0

Confermato durante questo passo (richiesto esplicitamente): il bottone per aggiungere manualmente un'altra visita a un ristorante già visitato **non entra nella 2.0**. Non è una scelta grafica rinviabile con un tocco di stile: servirebbe una funzione nuova (oggi l'unico modo di contare un ritorno è automatico, via GPS — `autoCheckin`/`addCheckin` in `services/db.ts`), e la regola 2 vieta di toccare quella logica in questo lavoro. Resta annotato qui come rinviato a un lavoro futuro, fuori dalla 2.0.

## Illustrazioni e pulizia emoji — commit "Redesign step 12: illustrazioni e pulizia emoji"

**Illustrazioni personalizzate trovate nel repo** (nessun percorso mi era stato dato: le ho cercate io). Non ci sono immagini in `public/` o `src/assets` — tutte le illustrazioni sono disegnate in SVG via codice:
- `src/components/foodSprite.ts` — lo sprite con i disegni fatti a mano (burger, Big Mac, pollo, toast, filet, wrap, patatine, bibita, McFlurry...), commentato "non toccare a mano, rigenerare dalla pagina di anteprima approvata". Usato da `FoodIcon.tsx` (l'illustrazione singola), `FoodPattern.tsx` (lo sfondo a motivo), `FoodRain.tsx` (la pioggia/i fuochi d'artificio di celebrazione) e dai marker della mappa.
- Timbri (`Stamp.tsx` + `stampArt.ts`) e adesivi delle regioni (`RegionSticker.tsx`): illustrazioni disegnate a parte, già usate solo nel passaporto/album.
- `EmptyTray.tsx`: il vassoio vuoto disegnato per le schede vuote.
- `CelebrationLab.tsx`: non è un'illustrazione ma un pannello di prova per le celebrazioni, visibile solo in sviluppo (`import.meta.env.DEV`) — mai nella build pubblicata, quindi fuori da questo controllo.

**Dove sono già usate, controllato contro l'elenco di DESIGN.md** (celebrazioni timbri/regioni, schede vuote, onboarding, toast "Bentornato…"/"Hai superato…", accento in "Ultima visita" e "Sfida un amico"): tutti i posti elencati le avevano già, da passi precedenti del redesign o da prima — `FoodRain` copre le celebrazioni di timbro/livello/regione, `EmptyTray` la Lista senza risultati, `FoodIcon` "Ultima visita" (Home) e la testata di Profilo/Amici. Un buco l'ho trovato e corretto: il foglio **"Hai superato {amico}!"** (`FriendToast.tsx`) usava l'emoji 🏆 invece di un'illustrazione — ora mostra l'icona del livello attuale (la stessa `FoodIcon` già usata in "Ultima visita"), coerente con la nota in `components/ui/Icon.tsx` ("le celebrazioni usano le illustrazioni disegnate, non le icone a linea").

**Ogni emoji di sistema rimasta, cercata in tutto `src/` (non solo nei quattro posti citati — l'ho estesa a ogni "stato" mostrato in giro, come chiede DESIGN.md)** e sostituita con un'icona a linea (`Icon`, lucide-react) o, dove il posto lo prevede, un'illustrazione:
- **Toast**: `FriendToast` (🏆 → `FoodIcon` del livello, vedi sopra), `VerifyToast` (📍 di fallback → icona pin), `AchievementToast`/`InstallPrompt`/`VisitDateSheet` (chiusura "✕" di testo → `Icon close`, lo stesso cerchietto già usato in `ShareSheet`/`VisitRatingSheet`/`MapView`), `UpdateBanner` (✨ → icona refresh), `NearbyPrompt` (📍 e 🎉 → icona pin, testo senza emoji).
- **Changelog**: `src/data/changelog.ts` aveva un'emoji per voce (➕ 🔑 🔒 🔁 🍟 👥); il campo `icon` ora è il nome di un'icona a linea (`users`/`key`/`lock`/`refresh`/`home`), e il foglio `WhatsNew.tsx` (aperto dopo un aggiornamento e dal Profilo) le disegna con `Icon`; anche la stellina ✨ nell'intestazione del foglio è diventata un'icona.
- **Titoli e stati**: `AccessReview` ("…è dentro ✓" tolto dal titolo), `Onboarding` (scheda di esempio nel giro di presentazione: 📅/★/✓ sostituiti con gli stessi `Chip`/`Icon` della card vera, così la guida mostra davvero come appare l'app; "✓ Sei dentro come…" e "📍 Subito dopo…" ora hanno un'icona invece del carattere), `SignInForm` ("🎉 … ti ha invitato!" → icona persone; "✓" del cerchio "Richiesta inviata" → `Icon check`), `Passport` (spunta "✓" sul timbro aperto → `Icon check`), `Receipt` (colonna "Visitati" nello scontrino condiviso → `Icon check`).
- **Icone "tipo di locale"** (aeroporto/stazione/area di servizio/drive/centro commerciale, mostrate su ogni card, sulla mappa e nel Dettaglio — non uno dei quattro posti citati esplicitamente, ma chiaramente "stato" quindi dentro la regola): `restaurantKind()` in `foodTheme.ts` restituiva un'emoji (✈️🚉⛽🚗🛍️), ora restituisce il nome di un'icona (`plane`/`train`/`fuel`/`car`/`shoppingBag`), disegnata nei quattro punti dove compariva (`McdonaldCard` ×2, `MapView`, `Dettaglio`).
- **Categorie del voto** (Pulizia/Personale/Spazi esterni/Velocità/Ordine giusto, nel foglio "Vota", in "Visita segnata" e nel Dettaglio): le emoji 🧼🙂🌳⚡🧾 sono diventate icone a linea (sparkles/smile/trees/zap/receipt).
- Un bottone "Verifica ora" (`McdonaldCard`) aveva un 📍 di testo: ora usa `Icon pin`.

**Emoji riviste e lasciate dove sono, con il motivo:**
- La stellina `★` sul pin "nuovo" della mappa (`MapView.tsx`, marker Leaflet costruiti come stringa HTML, non componenti React): è un carattere tipografico in una minuscola etichetta disegnata via Leaflet `divIcon`, non un'icona sostituibile senza costruire un SVG a mano in una stringa; l'ho rivista e lasciata, è coerente con l'uso già presente nel badge dei cluster.
- `MAP_APPS` in `utils/directions.ts` (🍎 Apple Maps, 📍 Google Maps, 🚗 Waze, nel selettore "App per le indicazioni" del Profilo): sono un ripiego per i loghi veri di app di terzi, che non posso disegnare o scaricare qui; una linea generica (es. una "mappa") perderebbe il significato di scelta fra app diverse. Lasciate, annotato come possibile miglioramento futuro (servirebbero i loghi veri, con le questioni di marchio che comportano).
- Testo di condivisione (non interfaccia dell'app, ma messaggi mandati fuori, via `navigator.share`/link/WhatsApp): "🍟" nell'invito di `Friends.tsx`, "🍔" nel testo e nell'immagine PNG di `shareCard.ts`. Emoji in un messaggio condiviso con altri è normale e atteso (non è uno schermo dell'app), lasciate.
- `★`/`◆` dopo il nome di una regione oro/diamante nel PNG condiviso (`shareCard.ts`, disegnato su `<canvas>` con `fillText`, non DOM): caratteri tipografici, non emoji a colori; cambiarli vorrebbe dire disegnare un percorso SVG a mano sul canvas per un segno minuscolo — lasciati.
- `InstallPrompt.tsx`: le "⬆️" nelle istruzioni passo-passo ("Tocca Condividi ⬆️") sono rimaste perché indicano l'icona vera che la persona vedrà nell'interfaccia di Safari/del telefono (un riferimento, non una decorazione); il titolo "📲 Installa…" e gli altri usi decorativi in quel file sono stati tolti.
- `InstallPrompt`/`VisitDateSheet`/`NearbyPrompt`: questi tre file non erano ancora passati ai token mz-* (stile precedente al redesign, `gray-900`/`mc-red` invece di `mz-*`) — ho tolto solo le emoji, senza rifare lo stile: segnalato qui perché va rivisto nella revisione finale.

**Cosa NON è cambiato:** nessun file in `services/`, `supabase/`, o le regole di GPS/visite/timbri/accesso/inviti. Solo testo, emoji, icone, nomi di campi dati (`RestaurantKind.emoji` → `RestaurantKind.icon`, `ChangelogEntry.items[].icon` da emoji a nome icona) e due script di test adattati agli stessi nomi nuovi, stesso numero di controlli.

**Come l'ho provato:** typecheck, build, `rm -rf dist && npm run build` con la stessa ricerca di sempre per i marcatori demo (assente), `npm run test:data` (tutti verdi, inclusi i due controlli di `restaurantKind` adattati ai nuovi nomi di icona); dal vivo in `?demo` — foglio "Novità nell'app" (forzato con `localStorage` a una versione vecchia) con le nuove icone per versione; Dettaglio e Lista di un McDonald's "Aeroporto" e uno "Stazione" con l'icona a linea al posto dell'emoji; votato le 4 categorie nel Dettaglio con le nuove icone e vista la riga "Media: 3.0" con la stellina disegnata; tema chiaro e scuro; 390px e 360px (scheda nuova per ogni prova, come appreso nel passo precedente) — nessun taglio o testo spezzato nei punti controllati; nessuna richiesta a Supabase durante le prove (controllato con la lettura delle richieste di rete).

**Da controllare tu dal telefono:**
- Indirizzo normale, solo guardare: scorri Home, Lista, Mappa, Dettaglio, Profilo (menu "App per le indicazioni") e il foglio "Novità" dal Profilo — controlla che non compaiano più faccine/emoji dove prima c'erano, specialmente nei toast se ne vedi comparire uno vero (es. "Hai superato" se sei in classifica con amici, o "Bentornato" tornando in un Mc già segnato).
- `?demo`: apri un Dettaglio di un ristorante con "Aeroporto"/"Stazione"/"Drive"/"Mall" nel nome e controlla l'icona accanto al titolo; vota le categorie e guarda le nuove iconcine.

---

## Service worker, primo avvio offline — nessun commit (nessuna modifica necessaria)

**Cosa ho provato, come chiede la regola 6** (`public/sw.js`, a server spento e con cache vuota): il worker non gira mai in `npm run dev` (si registra solo in build di produzione, `src/main.tsx` lo fa partire solo con `import.meta.env.PROD`), quindi ho fatto `npm run build` e servito `dist/` con `vite preview` su una porta a sé (5190, senza toccare il server di sviluppo su 5180 che stavi già usando tu). Poi:
1. Prima visita online: il worker si installa, mette in cache la shell (`ESSENTIALS`: pagina, manifest, icone, font) e via via ogni file visitato davvero (ho controllato il contenuto della cache: oltre agli essenziali c'erano già JS/CSS di Mappa, Stats, Passaporto, Lista, Dettaglio — l'app li precarica da sola mentre navighi).
2. **Server spento** (terminato il processo di `vite preview`, non solo disconnessa la rete) e pagina ricaricata da zero: l'app si è aperta perfettamente offline — guida di benvenuto, sfondo a motivo, font, icone, tutto a posto, zero errori in console.
3. **Cache vuota** (cancellati service worker e cache dal browser) con il server ancora spento, ricaricata la pagina: qui non c'è modo di evitare la pagina di errore del browser ("nessuna connessione") — è inevitabile, non un bug: se il telefono non si è mai collegato nemmeno una volta, il service worker stesso non si è mai potuto installare (serve la rete anche solo per scaricarlo la prima volta). Nessuna modifica a `sw.js` può aggirarlo.
4. Un file JS non ancora visitato (una scheda mai aperta mentre eri online, es. Amici) richiesto a server spento: fallisce con un errore di rete pulito (`TypeError: Failed to fetch`), lo stesso che avresti senza alcun service worker — non un crash, non una pagina bianca.

**Decisione: non ho toccato `public/sw.js`.** Il caso reale di "primo avvio offline" (hai già usato l'app online almeno una volta, poi la apri senza rete) funziona già bene, provato sopra. L'unico modo per coprire anche una schermata mai aperta prima di andare offline sarebbe precaricare in anticipo *tutti* i file JS di ogni schermata (non solo quelli visitati) — ma i loro nomi cambiano a ogni build (`index-xxxxx.js`) e per saperli in anticipo servirebbe generare l'elenco durante la build e iniettarlo in `sw.js` (toccare `vite.config.ts` o lo script di build, non il solo `sw.js`). È più di una piccola modifica, quindi per la regola 6 non l'ho fatta: resta qui descritta, nel caso tu voglia farla fare in un lavoro a sé.

**Da controllare tu dal telefono:** apri l'app online almeno una volta (come fai di solito), poi mettila in modalità aereo e riaprila: deve funzionare come nella prova sopra. Se invece provi su un telefono che non ha mai aperto l'app nemmeno una volta, in modalità aereo, vedrai la pagina di errore del browser — è l'unico caso in cui è normale vederla.

---

## Revisione finale — commit "Redesign step 14: revisione finale"

**Controlli fatti contro DESIGN.md, su tutte le schermate toccate nei passi precedenti:**
- **Parole vietate**: cercata "salvataggi"/"backup" in tutto `src/` — compaiono solo come nomi interni di variabili in `services/db.ts` (`SAFETY_KEY`, `getPreMigrationBackup`), mai in un testo che l'utente legge. Nessuna correzione necessaria.
- **Nessuna posizione mostrata agli amici**: controllato `Friends.tsx` e `services/friends.ts` — i dati di un amico sono solo conteggi e livello, mai lat/lon o indirizzo.
- **Nessun dato ripetuto**: il conteggio doppio nel Profilo era già stato tolto nel passo "Profilo"; non ne ho trovati altri in Home/Stats/Amici.
- **Emoji di sistema**: nessuna rimasta nei quattro posti della regola né negli altri "stato" cercati nel passo precedente; l'elenco di quelle lasciate di proposito (pin "nuovo" sulla mappa, loghi delle app di navigazione, testo di condivisione fuori dall'app) resta quello scritto lì.
- **Target da 44px**: confrontati i bottoni "Chiudi" dei fogli (Condividi, Vota, scheda sulla Mappa, scheda Regione, Amici, Achievement, Installa, Data visita) con `design/reference/Condividi.html`, che li disegna a 44×44px — nell'app erano tutti a 32×32px (`h-8 w-8`). **Corretto**: portati tutti a 44×44px (`h-11 w-11`), stessa icona, stesso posto, solo il cerchio tappabile più grande.
- **Colore del pallino "la mia posizione" sulla Mappa**: annotato nel passo Mappa come piccola differenza (`#2F6BE0` invece di `#5B9BFF` del riferimento). **Corretto** ora.
- **Scuro, chiaro, 390px, 360px**: riprovato un giro di fogli (Condividi, Dettaglio con voto, Lista con ricerca "stazione") dopo le correzioni sopra — nessun taglio, bottoni leggibili, contrasto ok in entrambi i temi. Non ho ripetuto da capo la prova di *ogni* schermata dei passi precedenti (richiederebbe rifare tutto il lavoro già fatto e verificato passo per passo): mi sono concentrato su ciò che ho toccato in questo passo.
- **Font e icone offline**: già confermato nel passo sul service worker (font, icone e la shell si caricano a server spento dopo una prima visita online).
- **Tema "Sistema"**: logica in `Profile.tsx`/`useMcdonaldStore` non toccata in questo passo (segue `prefers-color-scheme`, già provata nei passi precedenti); non ripetuta qui.

**Differenze rimaste rispetto a `design/reference/`, grosse, annotate (non corrette — richiederebbero un passo a sé):**
- **Schermate non ancora passate ai token mz-\***: `ConfirmSheet.tsx`, `MapAppChooser.tsx`, `VisitDateSheet.tsx`, `NearbyPrompt.tsx`, `InstallPrompt.tsx`, `WhatsNew.tsx`/`ChangelogSheet`, `AchievementToast.tsx`, `UpdateBanner.tsx` usano ancora lo stile di prima del redesign (`bg-white dark:bg-gray-900`, `mc-red`/`mc-yellow` invece di `mz-*`). Non erano nell'elenco degli 8 passi che mi avevi dato, quindi li ho solo spogliati delle emoji (passo precedente) senza rifarne l'aspetto — servirebbe un passo dedicato, schermata per schermata, con gli stessi confronti e le stesse prove fatte per Mappa/Lista/Home/eccetera.
- **Pin "verificato" sulla Mappa**: differenza già annotata nel passo Mappa (goccia blu con bagliore nel riferimento vs. sigillo rotondo nell'app) — lasciata, è una scelta di coerenza con il sigillo usato altrove, non corretta ora.
- **Icone delle app di navigazione** (`MAP_APPS` in `utils/directions.ts`): emoji 🍎/📍/🚗 al posto dei loghi veri di Apple Maps/Google Maps/Waze — lasciate, già annotato nel passo precedente (servirebbero i loghi veri, con le questioni di marchio che comportano).

**Come l'ho provato:** typecheck, build, `npm run test:data` tutti verdi dopo le correzioni; dal vivo in `?demo`, scuro e chiaro — aperto il foglio Condividi (bottone "Chiudi" ben più grande, icona ancora centrata, zoomato per controllare), Dettaglio con voto, Lista con ricerca.

**Da controllare tu dal telefono:** apri un paio di fogli (Condividi, Vota, la scheda che compare toccando un pin sulla Mappa) e controlla che il tasto "Chiudi" in alto si tocchi comodamente, senza dover mirare con precisione.

## Changelog 2.0 — bozza, non pubblicata

Non l'ho scritta nel vero `src/data/changelog.ts` né cambiato la versione in `package.json` (resta `1.4.0`): come chiesto, è solo una bozza qui, pronta per quando deciderai di pubblicarla.

```
Versione 2.0 — [data da decidere]
- Veste nuova per tutta l'app: Home, Mappa, Lista, Stats, Amici, Profilo e la schermata per entrare, ridisegnate da capo, più chiare sia in scuro che in chiaro.
- Nuova schermata Dettaglio: tocca una card di un ristorante per aprirla, con tutto quello che ti serve (stato, voto, numero di visite, "Portami lì").
- Nuova Strada dei livelli nel Profilo: vedi a colpo d'occhio dove sei e quanti ne mancano al prossimo livello.
- Un foglio "Visita segnata!" appena segni una visita, con il progresso verso il livello dopo.
- Le faccine nei messaggi dell'app sono diventate illustrazioni disegnate, per un aspetto più curato.
```

**Note per quando la pubblichi:** `scripts/test-changelog.ts` controlla che la versione in cima a `CHANGELOG` combaci con quella in `package.json` (tolto lo ".0" finale) — quando aggiungi questa voce, ricordati di alzare anche `"version"` in `package.json` a `"2.0.0"`, altrimenti `npm run test:data` si rompe apposta per ricordartelo.

---

## Pin "verificato" sulla Mappa, allineato al design — commit "Redesign: pin verificato e sigillo allineati a design/reference"

**Cosa cambia:**
- **Pin sulla Mappa** (`src/utils/mapMarkers.ts`, nuova `verifiedPinMarkup`): il verificato ora è la stessa goccia degli altri pin, ma blu lucente — gradiente `#A8CCFF→#2F6BE0`, alone morbido dietro, bagliore (`drop-shadow`) e una stellina scintillante in alto a destra, esattamente come `design/reference/Mappa.html` e `MappaChiaro.html`. Il colore dell'alone segue il tema (chiaro più scuro, scuro più chiaro: stessi valori di `--mz-blue`, già usato altrove nell'app). Selezionato: stesso anello giallo degli altri pin, stessa dimensione ingrandita — non più un cerchio a sé con contorno.
- **Il sigillo rotondo usato altrove** (cercato con una ricerca nel codice, non solo a occhio): `McdonaldCard.tsx` (Lista e Home, entrambe le varianti), `Dettaglio.tsx`, `Receipt.tsx` (scontrino/Condividi), `Onboarding.tsx` (scheda di esempio nella guida), `NearbyPrompt.tsx` ("Sei di nuovo qui?"), `VerifyToast.tsx` (toast di verifica riuscita), `UnmarkConfirm.tsx`. Tutti passano dallo stesso componente `VerifiedBadge.tsx`, quindi un'unica correzione lì li ha allineati tutti insieme: la forma era un anello a monetina zigrinata con animazione di rotazione e scintille — non è quella del design. L'ho sostituita con la vera forma di `design/reference/*.html` (una rosetta a sei punte, lo stesso path `M12 1.8l2.5 1.8...` identico in Lista.html, Home.html, Dettaglio.html e Visita.html, chiaro e scuro), stesso gradiente blu, stesso bagliore, stessa spunta bianca. Ho tolto la rotazione e le scintille animate: il riferimento non le ha, erano un'aggiunta di un passo precedente a questo lavoro.

**Cosa NON è cambiato:** nessun file in `services/`, nessuna logica di verifica — solo la forma disegnata di un badge già esistente. `VerifiedBadge` espone la stessa unica prop (`size`), quindi i file che lo usano non hanno dovuto cambiare.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi (nessun test dipendeva dalla vecchia forma); dal vivo in `?demo`, scuro e chiaro — Mappa coi filtri "Verificati", pin singolo e pin selezionato (zoomati per controllare bagliore/scintilla/anello), Lista con badge verificato nella card, Dettaglio di un verificato con sigillo grande; 360px senza tagli.

**Da controllare tu dal telefono:** apri la Mappa, filtra "Verificati", guarda un pin e tocca per selezionarlo — dovrebbe sembrare la stessa goccia luminosa del mockup, non più il cerchio di prima.

---

## Rassegna visiva — commit "Redesign: rassegna visiva e bottone Avanti duplicato in Accesso"

**Cosa ho fatto:** generati gli screenshot di ogni schermata richiesta, in `?demo`, scuro e chiaro, a 390px e 360px (iframe a larghezza fissa, come nei passi precedenti), salvati in `design/screenshots/` (aggiunta a `.gitignore`, non pubblicata). 20 schermate × 2 temi × 2 larghezze = 80 file: `Home`, `Lista`, `Mappa` (con scheda aperta), `Dettaglio`, `VisitaSegnata`, `Stats-Passaporto`, `Stats-Album`, `Condividi`, `Amici`, `SchedaAmico`, `Profilo`, `Percorso`, `Onboarding1-4`, `Account` (il passo "Sei dentro come…" fra le slide e il nome — non esplicitamente chiesto ma fa parte dello stesso giro, l'ho tenuto), `Nome`, `Accesso`, `Password`.

**Nota tecnica:** Ingresso, Accesso e Password sono invarianti al tema (restano sempre sul gradiente scuro, come la Strada dei livelli) — l'ho verificato dal vivo prima di fare lo screenshot "chiaro": pixel identico a quello scuro. Per queste schermate ho copiato il file scuro invece di rifare la cattura, risparmiando un giro di navigazione identico. `Accesso` e `Password` (il modulo vero di accesso, non la sola conferma "Sei dentro come…") sono stati raggiunti forzando temporaneamente lo stato con lo stesso hook di debug già usato nel passo Ingresso (`window.__s`, mai nel codice committato) — stavolta ho potuto vederli entrambi per davvero, cosa che nel passo Ingresso avevo dovuto lasciare non verificata.

**Differenze trovate, schermata per schermata, confrontando con `design/reference/`:**

- **Accesso — trovato e corretto un bug vero**: sotto il modulo email/password (o sotto "Accedi con Google"/"Ricevi un codice") restava visibile, disattivato ma ben visibile, anche il bottone globale "Avanti" dell'onboarding — doppio rispetto al bottone "Entra" del modulo stesso, che il mockup non ha. **Corretto** in `Onboarding.tsx`: quel bottone ora non si disegna affatto mentre il modulo di accesso è a schermo (restano i puntini di pagina e "Indietro", per poter tornare alle slide). Verificato dal vivo: ora c'è solo "Entra".
- **Condividi — "Salva come immagine" va a capo su due righe**, nel bottone dimezzato accanto a "Condividi": il mockup (`Condividi.html`) ha lì solo la parola "Salva", senza icona. **Non corretto**: `DESIGN.md` (riga 116) chiede esplicitamente "Condividi" / "Salva come immagine" per esteso, e per le regole del progetto `DESIGN.md` vince sempre sul mockup quando sono in disaccordo. Il testo va a capo ma resta leggibile, centrato, senza tagli — lo segnalo come piccola imperfezione estetica voluta dal testo più lungo, non la cambio.
- **Tutte le altre schermate** (Home, Lista, Mappa, Dettaglio, VisitaSegnata, Stats, Amici, SchedaAmico, Profilo, Onboarding, Nome): confrontate a vista con i rispettivi `design/reference/*.html` — nessuna differenza degna di nota oltre a quelle già annotate nei passi precedenti (Mappa, pulsanti Chiudi, pin verificato). Percorso resta volutamente senza equivalente chiaro, come già scritto nel passo Profilo.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi dopo la correzione; verificato dal vivo in `?demo` che il bottone duplicato in Accesso sia sparito e che "Entra" funzioni da solo.

**Da controllare tu dal telefono:** apri `design/screenshots/` sul computer (non è nel repository pubblicato) per vedere tutte le 80 immagini; se vuoi, prova anche tu il passo Accesso da telefono vero (serve un invito) per confermare che il bottone duplicato non c'è più.

---

## Otto difetti trovati dal vivo sul telefono (5 ottobre 2026), un commit ciascuno

Dopo la rassegna visiva, hai provato l'app vera sul telefono (non solo gli screenshot) e segnalato otto cose. Risolte tutte, una per commit:

### 1. Mappa -> Elenco -> Indietro portava alla Home, non restava nella sezione Mappa -- commit "fix: Mappa/Lista come un'unica sezione con interruttore condiviso"

**Il problema:** `Lista.tsx` aveva un bottone "Indietro" con un trucco di `history.pushState`/`popstate` che tornava sempre e solo alla Home -- un residuo di quando la Lista era raggiungibile solo dal bottone "Tutti i ristoranti" della Home. Da quando la Mappa ha un interruttore Mappa/Elenco in alto a destra, passare da Mappa a Elenco e poi toccare Indietro (o il tasto indietro del telefono) ti rispediva alla Home invece di restare "nella Mappa".

**Causa vera:** confrontando `design/reference/Lista.html` con `Mappa.html`/`MappaChiaro.html` ho visto che il mockup della Lista non ha affatto un bottone Indietro -- ha la stessa identica testata della Mappa (ricerca + lo stesso interruttore Mappa/Elenco, qui con Elenco acceso). `DESIGN.md` riga 110 lo conferma: "Lista: stessa testata...". Sono due vedute dello stesso elenco filtrato, non una schermata a se' con un suo Indietro.

**Corretto:** creato `MapListSwitch` (`src/components/ui/primitives.tsx`), lo stesso interruttore ora usato sia in `MapView.tsx` che in `Lista.tsx`. Tolto il bottone Indietro, il `pushState`/`popstate` e `goBack` da `Lista.tsx`. Il nav inferiore ora accende "Mappa" anche quando sei sull'Elenco (prima accendeva "Home").

**Provato dal vivo in `?demo`:** Mappa -> tocca Elenco (si accende, "Mappa" resta acceso sotto) -> tasto indietro del browser: nessuna voce di history da consumare, resti dove sei (prima di questo passo sarebbe saltato alla Home).

### 2. Piu' nessun modo per togliere una visita gia' segnata -- commit "fix: ripristina il modo di togliere una visita gia' segnata"

**Importante, segnalato per primo da te.** `requestToggle`/`UnmarkConfirm` (chiede conferma prima di togliere, con l'avviso che perdi voto/verifica) erano ancora nel codice ma irraggiungibili: appena un ristorante risultava visitato, la card mostrava solo "Sulla mappa", il Dettaglio nascondeva del tutto il bottone in fondo, e la scheda sulla mappa mostrava "Verifica ora"/indicazioni ma niente per togliere la visita.

**Causa:** nel passo "Decisione: Segna un'altra visita resta fuori dalla 2.0" il bottone del Dettaglio per un visitato era stato tolto *del tutto* (giustamente, non c'era alternativa prevista), ma cosi' facendo e' sparita anche l'unica via per invocare `requestToggle` su un visitato -- non solo la funzione nuova scartata, ma anche quella vecchia gia' esistente.

**Corretto:** aggiunto un bottone discreto (non la CTA gialla principale, per non confonderlo con "segna") in tre punti: icona cestino accanto a "Sulla mappa" nella card (Lista e Home), icona cestino accanto a "Indicazioni" nella scheda della Mappa, "Togli visita" testuale in fondo al Dettaglio quando il ristorante e' gia' visitato. Tutti richiamano `requestToggle`, che apre lo stesso foglio di conferma di sempre -- nessuna logica nuova, solo resa di nuovo raggiungibile.

**Provato dal vivo in `?demo`:** Lista filtrata "Visitati" -> cestino su una card -> si apre "Togli la visita?" con nome e avviso -> Annulla (non ho confermato, per non alterare i dati demo di prova).

### 3. Il "portafoglio" nelle Stats non aveva lo sfondo di Home/Profilo e il layout sembrava diverso -- commit "fix: portafoglio nelle Stats allineato a design/reference/Stats.html"

**Causa:** non era un problema di sfondo mancante -- il "portafoglio" nel mockup (`design/reference/Stats.html`/`StatsChiaro.html`) non e' affatto un eroe rosso come Home/Profilo: e' un titolo normale ("Il tuo portafoglio", non maiuscolo/piccolo) piu' tre card neutre affiancate (`bg-mz-surface`/`border-mz-line`, le stesse di ogni altra card dell'app), ciascuna con un numero grande e un pallino colorato prima dell'etichetta. L'app aveva invece una card rossa piena con tre colonne di solo testo bianco: diversa da Home/Profilo (niente motivo a cibo) *e* diversa dal vero disegno di Stats.

**Corretto:** rifatta la sezione come il riferimento -- titolo normale, bottone condividi come gli altri bottoni a icona dell'app, tre card `bg-mz-surface` in griglia.

### 6. Nel "portafoglio" Visitati e Verificati non si distinguevano a colpo d'occhio -- stesso commit del punto 3

Stessa correzione: ogni card ha ora un pallino colorato prima dell'etichetta -- verde per Visitati, blu per Verificati, giallo per Regioni -- gli stessi colori (`--mz-green`/`--mz-blue`/`--mz-yellow`) gia' usati per lo stato nella Lista e nelle card ristorante, cosi' il codice colore e' coerente in tutta l'app, non inventato apposta per questa card.

### 7. "0 regioni" non si capiva cosa volesse dire -- stesso commit del punto 3

Il riferimento mostra "0/20" (regioni complete su 20, le regioni italiane totali), non il numero nudo. Corretto: ora mostra `{regionsDone}/{summaries.length}`.

### 4. Il Percorso (Strada dei livelli) non aveva il tema chiaro -- commit "fix: Percorso, tema chiaro, linea gialla intera, testo doppio nei blocchi"

**Causa:** un commento nel codice diceva "niente tema chiaro... non c'e' una PercorsoChiaro.html di riferimento" -- non era (piu') vero, `design/reference/PercorsoChiaro.html` esiste con una sua palette completa (sfondo crema `#FFF8F0`, card bianche, stessi gialli/rossi di marca). Non so se il file non c'era quando e' stato scritto quel commento o se l'ho mancato io in un passo precedente: in ogni caso, oggi il riferimento chiaro c'e' e la schermata non lo usava.

**Corretto:** la pagina ora sceglie fra due palette (scura esistente, chiara nuova dal riferimento) in base al tema di sistema/app, con lo stesso meccanismo (`MutationObserver` sulla classe `dark` di `<html>`) gia' usato in `MapView.tsx`.

### 2bis. La linea gialla del percorso copriva solo l'ultimo tratto, non tutta la strada gia' fatta -- stesso commit del punto 4

**Causa:** il codice disegnava in giallo solo il tratto dal livello attuale al prossimo (con l'avanzamento parziale) -- i tratti *gia' completati* prima del livello attuale restavano del colore di sfondo (grigio/marrone), come se non fossi mai passato di li'.

**Corretto:** ora si disegna per intero, in giallo pieno, ogni tratto dal livello 1 fino al livello attuale, e poi il tratto verso il prossimo livello con l'avanzamento parziale come prima.

### 5. Nei blocchi bloccati, il numero di ristoranti compariva due volte ("LIVELLO 5 - 50 RISTORANTI" e poi "??? 50 RISTORANTI" sotto) -- stesso commit del punto 4

**Causa:** il codice aggiungeva "- N RISTORANTI" nell'etichetta LIVELLO per ogni blocco *bloccato*, e sotto ripeteva "N ristoranti" come sottotitolo -- la stessa soglia due volte. Confrontando col riferimento, la soglia nell'etichetta in alto va mostrata solo per il blocco *subito dopo* quello attuale (quello con la barra di avanzamento, "LIVELLO 2 - 5 RISTORANTI" nell'esempio chiaro), non per i bloccati piu' lontani.

**Corretto, con la tua idea di cambiare le parole invece di ripeterle:** l'etichetta in alto mostra la soglia solo sul blocco subito dopo quello attuale (come nel riferimento); i blocchi bloccati piu' lontani mostrano, una volta sola, "Mancano N ristoranti" (calcolato dalla soglia del livello meno le visite attuali) invece della soglia assoluta ripetuta.

**Come ho provato i punti 2bis, 4, 5 insieme:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo`, Profilo -> Strada dei livelli, scuro e chiaro -- verificato che la linea gialla arrivi intera fino al livello 4 (attuale), che i blocchi bloccati dicano "Mancano N ristoranti" una sola volta, che il blocco "prossimo" (livello 5) mostri la soglia nell'etichetta e la barra d'avanzamento come prima.

**Verificato dal vivo in `?demo` per tutti e otto i punti:** typecheck, build, `npm run test:data` verdi dopo ogni correzione; build di produzione ricontrollata senza alcuna traccia di `demoMode`/dati demo (`grep -rl demoMode dist/assets/*.js` vuoto).

**Da controllare tu dal telefono:** gli otto punti con l'app vera, non solo gli screenshot -- in particolare il punto 2 (Togli visita, l'avevi segnalato come il piu' urgente) e il punto 1 (Mappa/Elenco/Indietro, serve il tasto indietro vero del telefono per essere sicuri al 100%, io l'ho provato solo col tasto indietro del browser desktop).

---

## Nono difetto dal telefono: l'intestazione "saltava" passando da Mappa a Elenco -- commit "fix: intestazione Mappa allineata all'Elenco, niente piu' salto nel passaggio"

**Il problema:** segnalato da te -- passando dalla Mappa all'Elenco (o viceversa) con l'interruttore, la barra di ricerca e l'interruttore stesso si spostavano di qualche pixel invece di restare fermi, anche se DESIGN.md e il riferimento li vogliono come un'unica testata condivisa tra le due viste.

**Causa:** `MapView.tsx` posizionava quella testata (ricerca + `MapListSwitch`) a 12px dai lati (`left-3 right-3`) e a `calc(0.75rem + var(--safe-top))` dall'alto (12px + area sicura, nessun minimo), mentre `Lista.tsx` la mette a 20px dai lati (`px-5`, lo stesso usato in Home/Stats/Profilo/Amici) e a `max(var(--safe-top), 16px)` dall'alto -- lo stesso valore gia' usato dall'header rosso condiviso in `App.tsx`. Due valori diversi per la stessa testata: da qui il salto.

**Corretto:** `MapView.tsx` ora usa `left-5 right-5` e `top: max(var(--safe-top), 16px)`, identici a `Lista.tsx` -- nessun'altra modifica, la testata di Mappa ed Elenco ora condivide esattamente la stessa posizione.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi. Confronto dei valori (non uno screenshot pixel-perfect: in questa sessione lo strumento di cattura schermo si e' bloccato proprio passando da Mappa a Elenco, lo stesso intoppo gia' annotato altrove in questo file come limite dello strumento di prova, non dell'app -- confermato comunque con `read_page` che l'Elenco si carica correttamente subito dopo il cambio vista) -- i due file usano ora esattamente gli stessi valori (`left-5 right-5` / `px-5` = 20px; `max(var(--safe-top), 16px)` in entrambi), quindi non c'e' piu' alcuna differenza che possa produrre uno spostamento.

**Da controllare tu dal telefono:** apri la Mappa, passa all'Elenco e viceversa piu' volte con l'interruttore -- la barra di ricerca non deve piu' muoversi.

---

## Nuova sezione "I tuoi preferiti" nelle Stats -- commit "feat: sezione I tuoi preferiti (Mc piu' visitati) nelle Stats"

**Richiesta tua, non un difetto:** "aggiungerei una sezione, non so dove, dei Mc piu' visitati personale, forse nelle Stats".

**Cosa ho fatto:** nuova sezione in `Stats.tsx`, subito sotto il portafoglio (3 numeri) e prima del selettore Passaporto/Album -- elenco dei tuoi 5 McDonald's con piu' ritorni (calcolati con `visitCount`/`lastCounted` di `utils/checkins.ts`, la stessa funzione gia' usata per "×N visite" in Dettaglio e nelle card), in ordine decrescente. Ogni riga: numero, nome, citta', un chip "×N visite"; il tocco apre il Dettaglio dello stesso McDonald's (`openDetail`, la stessa apertura gia' usata da Home/Lista/carosello "Vicino a te"). La sezione non compare affatto se non hai ancora nessun ritorno (tutti a 1 visita): una classifica dove son tutti pari merito non direbbe niente. Aggiunta anche l'icona "fiamma" (`flame`, lucide-react) al set in `components/ui/Icon.tsx`, non ce n'era una adatta.

**Cosa NON e' cambiato:** nessun file in `services/`, nessuna nuova logica di conteggio -- la sezione legge soltanto `visits`/`mcdonalds` gia' in `useMcdonaldStore`, con la stessa funzione `visitCount` usata altrove; non inventa un contatore nuovo.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo` -- la sezione mostra 5 McDonald's di Napoli/Salerno con ritorni veri nei dati demo, ordinati, il tocco su una riga apre il Dettaglio giusto (controllato "McDonald's Casavatore": nome, visite, voto tutti corretti). Il tema scuro non l'ho riprovato con uno screenshot in questa sessione (lo strumento di cattura si e' bloccato ripetutamente, stesso limite gia' annotato sopra) -- la sezione pero' usa solo token `mz-*` (`bg-mz-surface`, `bg-mz-surface-2`, `text-mz-text`, `text-mz-muted`) gia' provati al buio in ogni altra parte di questa pagina, nessun colore nuovo.

**Da controllare tu dal telefono:** apri Stats con l'account vero -- se hai almeno un ritorno su un McDonald's, controlla che "I tuoi preferiti" mostri i posti giusti con il numero di visite corretto, e che il tocco apra il Dettaglio; se non hai mai un secondo ritorno sullo stesso posto, la sezione non deve comparire affatto (atteso, non un bug). Anche in tema scuro.

---

## Colori delle regioni (Album) troppo simili tra loro -- commit "fix: colori delle regioni distinti, legenda allineata alla mappa vera"

**Il problema, segnalato da te:** nell'Album di Stats i colori delle regioni "si confondono troppo tra oro e argento" -- una regione appena iniziata sembra "quasi gia' completata" anche se non lo e'.

**Causa, due bug distinti trovati guardando il codice:**
1. La legenda sopra la mappa (`TIER_LEGEND` in `Stats.tsx`) aveva una sua tavolozza di colori scritta a mano, diversa da quella vera dipinta sulla mappa (`TIER_FILL` in `utils/regionColors.ts`) -- due fonti di colore mai allineate. In piu' la legenda spiegava solo 3 dei 5 colori usati davvero (Argento/Oro/Diamante): "Vuota" e "In corso" non comparivano affatto, quindi una regione dipinta di uno di quei due colori non aveva alcuna spiegazione sotto.
2. Il colore vero di "In corso" (`progress`, una regione iniziata ma non finita) era un giallo pallido (`#F6E7B0`), molto vicino al giallo pieno di "Oro" (`#F5C542`, regione completa) -- la stessa famiglia di colore, solo piu' chiara. Una regione appena iniziata, dipinta di quel giallo pallido, poteva leggersi a colpo d'occhio come "quasi oro".

**Corretto:**
- `utils/regionColors.ts`: `progress` ora e' un terracotta spento (`#D9A46B`), fuori dalla famiglia di colore di oro e argento -- non si legge piu' come "oro sbiadito". `silver` e `empty` leggermente ritoccati (`#B9C2CB`/`#E4DED3`) per restare ben distinti l'uno dall'altro e dal nuovo terracotta. `gold` e `diamond` invariati (gia' ben distinti, nessuna lamentela su quelli).
- `Stats.tsx`: `TIER_LEGEND` ora importa `TIER_FILL` e usa esattamente quei colori, invece di una copia scritta a mano -- la legenda e la mappa non potranno piu' disallinearsi. Aggiunte le due voci mancanti, "Vuota" e "In corso": ora tutti e 5 i colori dipinti sulla mappa hanno una voce in legenda.

**Cosa NON e' cambiato:** nessuna modifica a `services/regions.ts` -- la logica che decide il tier di una regione (`regionTier`: diamond/gold/silver/progress/empty) e' la stessa di sempre, ho cambiato solo i colori con cui quei cinque stati vengono disegnati.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo`, Stats -> Album -- con i dati demo (2 regioni "in corso", il resto vuote) il terracotta delle regioni iniziate e' ora chiaramente diverso dal giallo che userebbe l'oro, la legenda sotto elenca tutti e 5 i colori e corrisponde esattamente a quelli sulla mappa; controllato in scuro e chiaro (cambiato tema dal Profilo, tornato su Stats -> Album): il terracotta resta ben distinto dal crema di "Vuota" in entrambi i temi.

**Da controllare tu dal telefono:** apri Stats -> Album con l'account vero -- le regioni dove hai iniziato ma non finito dovrebbero ora saltare all'occhio come "in corso" (terracotta), non piu' come un oro sbiadito; se hai gia' qualche regione oro o argento vera, controlla che restino ben distinguibili dalle "in corso".

---

## Ritocco ai colori "vuota" e "in corso" -- stesso giorno, commit "fix: in corso corallo invece di terracotta, vuota piu' chiara di argento"

**Ancora il tuo feedback, sulla correzione appena fatta:** il terracotta di "in corso" sembrava "bronzo" (troppo spento/metallico per una regione non ancora un traguardo), e temevi che "vuota" (grigio-beige chiaro) si confondesse con "argento" (grigio-blu chiaro) -- due colori chiari vicini sulla stessa mappa.

**Corretto in `utils/regionColors.ts`:**
- `progress` ("in corso"): da terracotta spento (`#D9A46B`) a corallo acceso (`#FF8F6B`) -- la stessa famiglia cromatica di "Da visitare" gia' usata altrove nell'app (`#FF8A7A` nei filtri di stato): una regione in corso non e' ancora un traguardo, quindi usa lo stesso linguaggio visivo di "non ancora fatto", non un colore metallico/dorato.
- `empty` ("vuota"): schiarito ancora (`#E4DED3` -> `#F2ECE1`, quasi carta bianca) e `silver` ("argento") scurito e reso piu' freddo/saturo (`#B9C2CB` -> `#9FA9B3`, un vero grigio metallo) -- i due ora si separano chiaramente per luminosita' e saturazione, non solo per tonalita'.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo`, Stats -> Album, sia in scuro che in chiaro (cambiato dal Profilo) -- il corallo di "in corso" non assomiglia piu' a un metallo, "vuota" resta quasi invisibile sullo sfondo mentre "argento" nella legenda si vede chiaramente come grigio pieno, ben separata.

**Da controllare tu dal telefono:** stesso giro di prima (Stats -> Album) -- controlla che il nuovo corallo ti convinca di piu' del terracotta, e che "vuota" e "argento" ora si distinguano bene a colpo d'occhio.

---

## Due difetti sulla Mappa trovati dal telefono: ricentra da solo, pioggia sotto il foglio -- commit "fix: tocco su un pin non ricentra piu' la mappa, pioggia sopra il foglio Visita segnata"

**I problemi, segnalati da te dopo aver provato l'app vera:**
1. Toccare un pin ricentrava sempre la mappa (e la riportava a uno zoom fisso), facendoti perdere il punto della mappa che stavi guardando.
2. Segnando una visita, la pioggia di emoji della celebrazione cadeva *sotto* il foglio "Visita segnata!" invece che sopra.

**Causa 1:** in `MapView.tsx`, il click su un pin chiamava sempre `focusMarker(mc, marker)`, che fa `map.setView(..., 16, ...)` e poi centra di nuovo sul marker -- pensata per i casi in cui il ristorante potrebbe essere fuori schermo o dentro un cluster (risultato di ricerca, "il piu' vicino" dalla Home), ma usata anche per il caso piu' comune: toccare un pin gia' visibile sullo schermo, dove non serve spostare nulla.

**Causa 2:** `FoodRain` (`z-[2500]`) ha sempre avuto uno z-index piu' basso del foglio "Visita segnata!" (`VisitaSegnataSheet`, `z-[2600]`) -- una scelta voluta all'inizio (commento nel codice: il foglio doveva restare sopra per essere subito usabile), ma visivamente sbagliata secondo te: la pioggia restava nascosta dietro.

**Corretto:**
- `MapView.tsx`: il tocco su un pin ora chiama solo `setSelectedId(mc.id)` -- seleziona il pin (anello giallo, scheda in basso) senza toccare la mappa. `focusMarker` resta invariata e viene ancora usata per i due casi che ne hanno davvero bisogno: risultato di ricerca e "il piu' vicino" dalla Home.
- `FoodRain.tsx`: z-index portato da `2500` a `2700`, sopra ai `2600` del foglio "Visita segnata!" (e di `VisitRatingSheet` quando `aboveCelebration`). La pioggia resta `pointer-events-none`, quindi cade sopra senza bloccare i tocchi sul foglio.

**Cosa NON e' cambiato:** nessuna logica di visite/conteggio/celebrazioni -- solo *dove* si clicca per spostare la mappa e *l'ordine visivo* di due livelli gia' esistenti.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo` -- toccati piu' pin "da visitare"/"visitato" in sequenza: la mappa e' rimasta esattamente nella stessa inquadratura (stesso pan, stesso zoom) ogni volta, solo il pin toccato si seleziona (anello giallo) e la scheda in basso cambia; segnata una visita, controllato che `.food-rain` compaia con `z-index: 2700` (sopra il foglio, che e' a 2600). **Nota per la prova dal telefono:** la pioggia per una visita "semplice" (nessun livello/regione/timbro sbloccato) e' molto breve -- nei miei test durava meno di un secondo invece dei 3,6s che il codice sembra prevedere, un comportamento che c'era gia' prima di questa correzione e che non ho toccato (non era quello che mi avevi segnalato); se sul telefono ti sembra troppo veloce per notare che ora e' sopra invece che sotto, dimmelo e lo guardo a parte.

**Da controllare tu dal telefono:**
- Mappa: tocca diversi pin in sequenza, anche zoomando/spostandoti prima -- la mappa non deve piu' saltare altrove.
- `?demo`: segna una visita e guarda se vedi la pioggia di emoji passare sopra il foglio "Visita segnata!" (potrebbe essere molto rapida, vedi nota sopra).

---

## Il sigillo verificato: punte non uniformi, pin della Mappa poco lucente -- commit "fix: sigillo verificato con punte uniformi e un po' di scintillio, ovunque nell'app"

**I problemi, segnalati da te:** il pin verificato sulla Mappa non sembrava abbastanza lucente/dinamico; il sigillo blu (il "badge" con la spunta, nell'Elenco e altrove) aveva le punte della rosetta non uniformi tra loro. Chiesto di sistemarlo e renderlo un po' piu' dinamico, **ovunque compare nell'app**.

**Causa delle punte non uniformi:** `SEAL_PATH` in `VerifiedBadge.tsx` era il percorso ricalcato a mano da `design/reference/*.html` -- fedele al mockup, ma le sue 18 coordinate non erano equidistanti dal centro: alcune punte della rosetta risultavano piu' lunghe o piu' strette di altre. Non un bug di rendering: proprio i numeri del percorso erano asimmetrici.

**Un solo componente condiviso, quindi una sola correzione per tutta l'app:** `VerifiedBadge.tsx` e' gia' l'unico componente usato per il sigillo ovunque compaia -- l'ho verificato cercandolo nel codice: card di Lista e Home (`McdonaldCard.tsx`), Dettaglio, lo scontrino di Condividi (`Receipt.tsx`), la scheda di esempio nell'Onboarding, "Sei di nuovo qui?" (`NearbyPrompt.tsx`), il toast di verifica riuscita (`VerifyToast.tsx`), "Togli visita" (`UnmarkConfirm.tsx`) e l'etichetta sulla Mappa. Sistemare questo componente una volta sola allinea tutte queste schermate insieme, come chiesto.

**Corretto:**
- **`VerifiedBadge.tsx`**: nuovo `SEAL_PATH`, calcolato (non ricalcato a mano) come una vera rosetta a sei punte -- dodici vertici alternati a due raggi fissi (10,2 e 7,3) ogni 30°, quindi tutte e sei le punte sono identiche per costruzione, non ad occhio. Aggiunto un alone blu morbido dietro al sigillo (stesso colore del bagliore gia' presente) e due piccole scintille bianche su due punte opposte, che si accendono e spengono a turno.
- **`utils/mapMarkers.ts`** (`verifiedPinMarkup`, il pin sulla Mappa): stesso linguaggio -- l'alone dietro la goccia ora respira (l'opacita' sale e scende piano) e ho aggiunto una seconda stellina scintillante sul lato opposto alla prima (che gia' c'era ma era statica), cosi' il pin non sta piu' fermo.
- **`App.css`**: due nuove classi condivise, `mz-verified-glow` (il respiro dell'alone) e `mz-verified-sparkle` (lo scintillio, che riusa lo stesso movimento gia' usato per la stella dei McDonald's nuovi sulla Mappa, `mc-new-twinkle` -- non ne ho inventato uno nuovo) -- usate sia dal sigillo React sia dal pin, che e' markup SVG scritto a mano per Leaflet: stesse due classi, stesso comportamento, un solo posto dove sono definite. Rispettano "meno movimento" (`prefers-reduced-motion`), come gia' le altre animazioni dell'app.

**Cosa NON e' cambiato:** nessuna logica di verifica -- solo la forma del percorso e due animazioni CSS aggiunte a elementi gia' esistenti.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; dal vivo in `?demo` -- Mappa filtrata "Verificati", zoomato su piu' pin singoli (il bagliore si vede bene, le scintille sono piccole e si notano meno in uno screenshot fermo ma ci sono, confermate anche leggendo il codice generato); Elenco filtrato "Verificati", zoomato sul sigillo di una card: le sei punte sono ora chiaramente identiche; Dettaglio (sigillo piu' grande, 56px): punte uniformi e le due scintille ben visibili accanto al sigillo. Scuro e chiaro (cambiato dal Profilo, tornato sulla Mappa): il bagliore si vede bene su entrambi gli sfondi.

**Da controllare tu dal telefono:** apri l'Elenco o il Dettaglio di un verificato -- le sei punte del sigillo devono sembrarti tutte uguali; guarda il sigillo per qualche secondo per cogliere lo scintillio (e' discreto, non vistoso). Sulla Mappa, filtra "Verificati" e guarda un pin per qualche secondo: il bagliore blu dietro dovrebbe respirare piano invece di restare fermo. Dimmi se vuoi che lo scintillio sia piu' marcato o piu' discreto.

---

## Il sigillo verificato a 10 punte -- commit "fix: sigillo verificato a 10 punte"

**Richiesta tua:** il sigillo blu passa da 6 a 10 punte.

**Cosa ho cambiato:** solo `SEAL_PATH` in `VerifiedBadge.tsx`: venti vertici alternati a due raggi fissi (10 e 8) ogni 18°, quindi le dieci punte sono identiche per costruzione. Le due scintille sono state spostate su due punte opposte della nuova forma. Essendo l'unico componente usato ovunque (Lista, Home, Dettaglio, scontrino, Onboarding, ecc.), cambia dappertutto insieme. Il pin della Mappa e' una goccia, non un sigillo: invariato.

**Come l'ho provato:** typecheck, build, `npm run test:data` verdi; in `?demo`, Elenco filtrato "Verificati": il sigillo ha ora la forma a 10 punte.

**Da controllare tu dal telefono:** sigillo nell'Elenco e nel Dettaglio (ingrandito si vede meglio): dieci punte uguali.

---

## Richiesta di entrare: niente codice, niente seconda email dopo Google -- commit "fix: richiesta di entrare senza codice, email di conferma quando vieni accettato"

**I problemi, segnalati da te (provando come nuovo utente):** (1) dopo "Chiedi di entrare" l'app mostrava il campo per il codice, che avevamo detto di eliminare; (2) entrando con Google con un account non ancora dentro, l'app chiedeva di riscrivere l'email, che Google aveva gia' dato; (3) Google mostra un sito dall'aspetto strano al momento dell'accesso.

**Causa:** (1) il passo "Richiesta inviata" (`SignInForm.tsx`) conteneva il modulo del codice, e il server (`review-access`) all'accettazione mandava il codice via Supabase. (2) L'errore "non sei dentro" non portava con se' l'email: l'app tornava al passo "scrivi la tua email". (3) Non e' nel codice: e' l'indirizzo tecnico di Supabase che Google mostra come nome dell'app.

**Cosa ho cambiato:**
- `supabase/functions/review-access`: quando accetti, non parte piu' il codice; parte una mail "Sei dentro McDonaldz!" (Resend, come la mail di richiesta) con il bottone "Apri McDonaldz". La risposta dice `notified`.
- `AccessReview.tsx`: dice "Gli e' arrivata un'email: puo' entrare", o, se non e' partita, "avvisalo tu".
- `SignInForm.tsx`: "Richiesta inviata" senza campo codice, solo "Ho capito"; con Google, se l'account non esiste, si salta a "chiedi di entrare" (solo il nome) con l'email gia' presa da Google; se eri gia' stato accettato, si va al normale accesso.
- `account.ts`: `NotInvitedError` porta l'email letta dalla prova di Google (solo per precompilare: il server non se ne fida).

**Cosa NON e' cambiato:** il codice resta per chi arriva da un invito di un amico e per "Prima volta o password dimenticata?".

**Come l'ho provato:** typecheck, build, `npm run test:data` (incluso `test-account`) verdi. Non provato dal vivo: i flussi usano Supabase e Google veri, e le regole dicono zero richieste in prova.

**Da fare tu (fuori dal codice):**
1. Pubblicare la funzione: `supabase functions deploy review-access`.
2. Resend con `onboarding@resend.dev` puo' scrivere solo al tuo indirizzo: per scrivere agli altri serve verificare un tuo dominio in Resend e cambiare `from`. Finche' non lo fai, la mail non parte e la schermata dice "avvisalo tu".
3. Sito strano di Google: console Google Cloud, "Schermata consenso OAuth", imposta nome app e dominio.

**Da controllare tu dal telefono:** con un account Google nuovo: solo "scrivi come ti chiami", senza ridigitare la mail; dopo "Chiedi di entrare" nessun campo codice; all'accettazione, la mail arriva (se il dominio e' verificato).

---

## Condividi: tolta la frase "Solo numeri: niente posizione, niente nomi di amici" -- commit "fix: tolta la frase sotto Condividi"

**Segnalato da te:** la frase in fondo al foglio Condividi non si capisce.

**Cosa ho cambiato:** in `ShareSheet.tsx` ho tolto la riga. Nient'altro: il contenuto dell'immagine condivisa non cambia.

**Come l'ho provato:** typecheck e build verdi.

**Da controllare tu dal telefono:** Stats, Condividi: sotto i due bottoni non c'e' piu' la frase.

---

## Filtri (Tutti / Da visitare / ...): si capisce che la barra scorre -- commit "fix: i filtri mostrano dove si puo' scorrere"

**Segnalato da te:** nella barra dei filtri non si capiva che bisogna scorrere di lato.

**Causa:** su un telefono stretto "Nuovi" (e a volte "Verificati") esce dal bordo, ma non c'era nessun segno che ci fosse altro.

**Cosa ho cambiato:** `StatusFilter.tsx`: sul lato dove c'e' ancora da scorrere, la barra sfuma verso il bordo e compare una piccola freccia. Il segno sparisce da solo quando sei arrivato in fondo e riappare sul lato opposto. Se la barra entra tutta, non si vede nulla. Vale ovunque la barra scorre (la Lista).

**Come l'ho provato:** typecheck, build, `test:data` verdi; in `?demo`, restringendo la barra: all'inizio sfuma a destra con la freccia, in fondo sfuma a sinistra con la freccia opposta.

**Da controllare tu dal telefono:** Elenco: la freccia a destra della barra e la sfumatura devono dire "c'e' altro"; scorrendo, cambiano lato.

**Ritocco ai filtri (dopo la tua prova):** la sfumatura era troppo corta e la freccia poco visibile. In `StatusFilter.tsx` la sfumatura passa da 28 a 56 px e la freccia e' piu' grande (18 px) e piu' contrastata. Provato in `?demo`: la freccia si legge bene accanto al filtro che sfuma.

---

## I tuoi preferiti: compatti e a scomparsa -- commit "fix: I tuoi preferiti compatti, a scomparsa"

**Segnalato da te:** la sezione era troppo invadente; volevi tenerla ma molto piu' compatta (scelta: riga a scomparsa).

**Cosa ho cambiato:** `Stats.tsx`: ora e' una sola riga "I tuoi preferiti" con una freccia, chiusa all'inizio. Toccandola si apre un unico riquadro con i 5 posti su righe sottili (numero, nome, citta', ×N). Toccare un posto apre sempre il suo Dettaglio. Chiusa occupa una riga; resta nascosta se non hai ritorni.

**Come l'ho provato:** typecheck, build, `test:data` verdi; in `?demo`: chiusa, una riga sotto i tre numeri; aperta, le 5 righe.

**Da controllare tu dal telefono:** Stats: la riga si apre e si chiude, i posti si toccano comodamente e portano al Dettaglio.

## Dettaglio a tutto schermo, bidone uguale ovunque, "Togli visita" più difficile

**Cosa non andava.** Il Dettaglio non si capiva come un "foglio" (comparsa secca), si chiudeva solo con la freccia, e "Togli visita" era una X con scritta, mentre su card e mappa è un bidone. Togliere una visita bastava un tocco + un tocco.

**Cosa è cambiato.**
- Stats: tolta la scritta "Il tuo portafoglio" (restano il pulsante condividi e i tre numeri).
- Dettaglio: sale dal basso a tutto schermo, con la maniglia in alto. Se sotto non c'è un bottone (ristorante già visitato o chiuso = solo consultazione) puoi trascinare la maniglia verso il basso per chiuderlo. Se sotto c'è "Segna visita", il trascinamento non c'è: si esce dalla X.
- La X di chiusura è la stessa di tutti gli altri fogli (tonda, in alto a destra).
- "Togli visita" è ora il bidone (stesso di card e mappa), in alto accanto alla X. Per confermare bisogna **tenere premuto** il bottone rosso per quasi un secondo (vale ovunque si tolga una visita).
- Controllo generale: bidone = togli visita, X = chiudi, in tutta l'app; non ho trovato altre incoerenze di questo tipo.

**Come l'ho provato.** Solo con `?demo`: aperto un ristorante da visitare (nessun trascinamento, X ok) e uno visitato (bidone, conferma con tasto da tenere premuto, trascinamento maniglia che chiude). Typecheck, build, test:data ok.

**Da controllare tu dal telefono.**
1. Tocca un ristorante da visitare: sale dal basso, c'è "Segna visita" e la X.
2. Tocca un ristorante visitato: trascina la barretta in alto verso il basso, si chiude.
3. Su un visitato tocca il bidone: serve tenere premuto "Tieni premuto" finché si riempie; se lasci prima, non succede niente.

## Condividi nel Profilo, Dettaglio come scheda (non a tutto schermo), trascinabile ovunque

**Cosa è cambiato.**
- "Condividi i tuoi numeri" non è più in Stats: è una riga nel Profilo (sopra Account). Stesso scontrino di prima.
- Il Dettaglio non è più a tutto schermo: è una scheda in basso, della stessa forma di quella che si apre toccando un ristorante sulla mappa, con lo sfondo scurito come nel foglio "Visita segnata". Sale dal basso.
- Nella sola consultazione (ristorante visitato o chiuso) la scheda si chiude trascinandola verso il basso da **qualsiasi punto** (non solo dalla barretta), oppure toccando lo sfondo scuro. Se in fondo c'è "Segna visita" non si trascina e lo sfondo non chiude: si esce dalla X. Se la scheda è lunga e scorri il contenuto, il trascinamento parte solo quando sei in cima.

**Come l'ho provato.** Solo `?demo`: scheda in basso con sfondo scuro, trascinamento dal titolo che chiude (simulato col mouse; col dito non l'ho potuto provare). Typecheck, build, test:data ok.

**Da controllare tu dal telefono.**
1. Profilo: c'è "Condividi i tuoi numeri" e apre lo scontrino; in Stats non c'è più.
2. Tocca un ristorante visitato: scheda in basso con sfondo scuro. Trascinala in giù dal centro (sul nome, sul voto…): si chiude. Prova anche a toccare lo sfondo.
3. Tocca uno da visitare: non si chiude trascinando né toccando lo sfondo, solo con la X.
4. Con la scheda lunga: scorri il contenuto, poi torna in cima e trascina: deve chiudersi senza saltare.

## Timbri: pagine Ritorni e Ritmo

**Causa.** Volevi timbri legati alle visite. La prima versione (Ritorni / Fedeltà) misurava due volte la stessa cosa, e il "Cinquanta pasti" non andava bene: tolto.

**Cosa ho cambiato.** Due pagine nuove nel Passaporto.
- Ritorni: "Habitué" (2 ritorni nello stesso McDonald's), "Di casa" (5 ritorni), "Cliente affezionato" (almeno 2 ritorni in 10 McDonald's diversi).
- Ritmo: "Settimana dopo settimana" (almeno una visita a settimana per 4 settimane di fila, lunedì-domenica).
- Anche: "Fedelissimo" (10 ritorni nello stesso McDonald's) e "Pendolare" (ritorni in 3 McDonald's diversi della stessa provincia: nell'elenco la "città" è in realtà la provincia, es. Anzio conta come Roma).
- Ritmo, in più: "Pranzo e cena" (due visite contate nello stesso McDonald's lo stesso giorno, a 4 ore di distanza).
Contano solo i ritorni e le visite confermate dal GPS, come gli altri timbri sul quando.

**Come l'ho provato.** Typecheck, build, test passaporto (serie di settimane, settimana saltata, visite solo segnate).

**Da controllare tu dal telefono.**
1. Stats, Passaporto: scorri fino alle pagine "Ritorni" e "Ritmo".
2. I timbri sono spenti con il contatore (es. 0/2, 0/10, 0/4). Ritorni ora ne ha 5, Ritmo 2.

## Stats: frase sotto i tre numeri

**Causa.** "48 visite in tutto, ritorni compresi" non era chiara.

**Cosa ho cambiato.** Ora dice "48 visite totali, in 40 McDonald's diversi" (compare solo quando hai fatto almeno un ritorno).

**Come l'ho provato.** Typecheck.

**Da controllare tu dal telefono.** Stats: sotto i tre numeri c'è la nuova frase (solo se hai ritorni).

## Stats: tre numeri a colori, con icona e barra

**Causa.** I tre numeri erano tutti bianchi e "spenti": si distinguevano solo per un pallino.

**Cosa ho cambiato.** Ogni card ha il numero del suo colore (verde Visitati, blu Verificati, giallo Regioni), una barra di avanzamento (poi tolta l'icona sullo sfondo: non serviva, e la barra era troppo sottile e quasi invisibile: ora è più alta, con la pista dello stesso colore più chiaro e un minimo visibile): visitati su tutti i McDonald's, verificati sui visitati, regioni completate sul totale.

**Come l'ho provato.** Typecheck e demo (`?demo`): colori, icone e barre si vedono.

**Da controllare tu dal telefono.** Stats: i tre numeri sono colorati con la barra sotto, ben visibile anche se quasi vuota; il tema chiaro e le barre molto corte (40 su 834) si leggono bene.

**Aggiunta (simboli nelle card).** In alto a destra di ogni card c'è il simbolo già usato nel resto dell'app: il cerchio verde con la spunta delle card ristorante (Visitati), il sigillo blu di "Visita verificata" (Verificati), un cerchio giallo con l'icona mappa (Regioni). Nessun disegno nuovo. Da controllare dal telefono: i tre simboli stanno in alto a destra senza coprire il numero.

## Timbri: regioni e geografia solo con le visite verificate, nuove pagine Visite e Verificate

**Causa.** Molti timbri si prendevano troppo presto, e non c'erano timbri sul numero di visite.

**Cosa ho cambiato.**
- Regioni e Geografia (Esploratore, Mezza Italia, Giro d'Italia a morsi, Eroe del quartiere, Regione spolpata, Album a metà, Da Nord a Sud, Isolano, Metropolitano, Una per provincia) ora contano **solo le visite verificate dal GPS**. Le soglie sono rimaste uguali: la difficoltà viene dalla verifica. Le descrizioni lo dicono ("visite verificate").
- Restano su tutte le visite: "Primo timbro", i tipi di locale, "Ci sono stato prima che chiudesse", "Critico gastronomico" e "Fortunello".
- Chi ha già preso un timbro lo tiene: i timbri ottenuti non si tolgono mai.
- Nuova pagina **Visite** (McDonald's diversi segnati): 10, 25, 50, 100, 250.
- Nuova pagina **Verificate**: 5, 25, 50, 100. "Sul posto" (25) si è spostato qui dalle Rarità, stesso id, quindi chi lo ha lo tiene. Nuovi: Primo sigillo, Sigillo di ferro, Cento sigilli.
- Per i simboli ho riusato quelli già nel passaporto. Due colori nuovi di inchiostro (verde e blu).

**Come l'ho provato.** Typecheck, build e test:data (test del passaporto aggiornati e due nuovi).

**Da controllare tu dal telefono.**
1. Stats, Passaporto: ci sono due pagine nuove, "Visite" e "Verificate".
2. Nel demo alcune visite sono verificate e altre no: i timbri Regioni e Geografia devono riflettere solo quelle verificate.
3. "Sul posto" ora sta nella pagina Verificate.

## Timbri: tipi di locale e chiuso solo verificati, Critico a 25 voti

**Causa.** Aeroporto, stazione, drive, centro commerciale, autostrada e "Ci sono stato prima che chiudesse" si prendevano anche con una visita segnata a mano.

**Cosa ho cambiato.**
- I cinque tipi di locale, "Collezione completa" e "Ci sono stato prima che chiudesse" contano solo le visite verificate dal GPS (le descrizioni lo dicono).
- "Critico gastronomico" sale da 10 a 25 ristoranti votati.
- Segreti, Ritorni e Ritmo: nessun cambio. Chi ha già preso un timbro lo tiene.
- Ora solo "Primo timbro", le due pagine Visite e Fortunello contano anche le visite non verificate.

**Come l'ho provato.** Typecheck, build, test:data (test del passaporto aggiornati: aeroporto con visita solo segnata non vale, chiuso solo verificato, Critico 24 no / 25 sì).

**Da controllare tu dal telefono.**
1. Passaporto, pagina Tipi di locale: le descrizioni dicono "(visita verificata)".
2. Nel demo, i tipi di locale si accendono solo se la visita è verificata.
3. Rarità: "Critico gastronomico" chiede 25.

## Mappa: la barra in alto non esce più dallo schermo stretto

**Causa.** Su telefoni stretti (360 px) la casella "Cerca un McDonald's" non si restringeva e spingeva fuori l'interruttore Mappa/Lista: il pulsante Lista restava tagliato a metà.

**Cosa ho cambiato.** La casella di ricerca ora può restringersi (`min-w-0`); il testo suggerito si accorcia al posto del pulsante.

**Come l'ho provato.** Solo `?demo`, schermo da 360 px in tema chiaro e scuro: l'interruttore si vede intero. Typecheck ok.

**Da controllare tu dal telefono.** Mappa: in alto ci sono la ricerca e i due pulsanti (mappa gialla e lista) tutti visibili, anche su un telefono piccolo.

## Mappa: il pulsante "Centra sulla mia posizione" si vede anche quando è spento

**Causa.** Senza la posizione del telefono il pulsante è spento e lo era troppo (40% di opacità, grigio su mappa scura): sembrava sparito.

**Cosa ho cambiato.** Da spento resta ben visibile (75%) e con l'icona in grigio chiaro; da acceso è come prima.

**Come l'ho provato.** Solo `?demo` (dove la posizione non c'è, quindi il pulsante è spento), tema chiaro e scuro. Typecheck ok.

**Da controllare tu dal telefono.** Mappa, in basso a destra sopra lo zoom: il pulsante si vede sempre; con la posizione attiva è bianco/scuro come le card, e toccandolo centra la mappa su di te.

## Passaporto: testi più grandi

**Causa.** Nelle pagine del Passaporto molti testi erano da 9,5–11 px: al limite della leggibilità su telefono.

**Cosa ho cambiato.**
- Frase sotto il titolo di pagina, conteggio "0 su 7", descrizione del timbro toccato, "X timbri" sulla copertina: 12 px (prima 11).
- Date sotto i timbri: 10,5 px (prima 9,5). Contatori tipo "1/5" e numero di pagina: 11 px (prima 10).
- Il riquadro con la descrizione del timbro toccato ora ha lo sfondo pieno (chiaro o scuro): prima era trasparente e a volte si sovrapponeva alle scritte dei timbri sotto.

**Come l'ho provato.** Solo `?demo`, schermo da 360 px, tema chiaro e scuro: pagina Regioni e riquadro del timbro "Regione spolpata" (il testo più lungo) tutto leggibile. Typecheck ok.

**Da controllare tu dal telefono.**
1. Stats, Passaporto: apri una pagina e leggi frase, contatori e date senza strizzare gli occhi.
2. Tocca un timbro con la descrizione lunga (es. "Regione spolpata"): il riquadro in basso copre la riga sotto invece di mescolarsi con le sue scritte.

## Lista: l'interruttore Mappa/Lista non esce più dallo schermo

**Causa.** Stesso difetto della Mappa, ma nella Lista (che l'altra correzione non toccava): la casella di ricerca non si restringeva e spingeva l'interruttore fuori dallo schermo (a 360 px di 30 px, a 390 px senza margine a destra).

**Cosa ho cambiato.** La casella di ricerca della Lista ora può restringersi, come quella della Mappa.

**Come l'ho provato.** Solo `?demo`, misurato a 360 e 390 px: l'interruttore finisce a 20 px dal bordo destro, uguale nella Mappa e nella Lista. Typecheck ok.

**Da controllare tu dal telefono.** Mappa → icona lista: in alto, ricerca e interruttore hanno lo stesso margine a destra sia nella Mappa sia nella Lista.

## Home: un pulsante principale e la posizione spiegata

**Causa.** Aprendo l'app non era chiaro cosa fare: nella Home non c'era nessun pulsante per segnare una visita (si arrivava alla lista solo toccando "Tutti i ristoranti", che sembrava secondario). E "Vicino a te", con la posizione spenta, era solo un testo senza nessuna azione.

**Cosa ho cambiato.**
- Subito sotto il riquadro del progresso c'è il pulsante giallo "Segna una visita": apre la lista dei ristoranti, dove ognuno ha il suo "Segna visita". È l'unico pulsante giallo della Home.
- "Tutti i ristoranti" è sparito: portava alla stessa lista.
- Con la posizione spenta, "Vicino a te" dice che cosa fare ("Attivala dalle impostazioni del browser per questo sito: poi torna qui…") e offre il pulsante "Cerca sulla mappa".

**Come l'ho provato.** Solo `?demo` (dove la posizione è spenta), schermi da 390 e 360 px, tema chiaro e scuro; il pulsante apre la lista. Typecheck ok.

**Da controllare tu dal telefono.**
1. Home: sotto il riquadro rosso c'è il pulsante giallo "Segna una visita" e apre la lista.
2. Se la posizione è spenta, in "Vicino a te" c'è la spiegazione e "Cerca sulla mappa" apre la mappa.
3. Non c'è più "Tutti i ristoranti" in fondo.

## Numeri e parole coerenti: visite verificate e "Regioni"

**Causa.** Gli stessi numeri e le stesse parole volevano dire cose diverse. "Regioni 0/20" in Stats sono quelle finite, ma dopo 40 visite sembrava un errore; i timbri delle regioni contano le regioni visitate e solo con visite verificate, e questo non era scritto da nessuna parte nelle schermate di Stats e del Passaporto. In Home e nel foglio "Visita segnata", "10 / 20" sembrava "10 visite su 20 in tutto".

**Cosa ho cambiato.**
- Stats: sotto i tre numeri c'è una riga che spiega "Verificati" ("segnati mentre eri sul posto") e "Regioni" ("quelle in cui hai visitato tutti i McDonald's").
- Passaporto, copertina: una frase dice che regioni, geografia e tipi di locale contano solo le visite col sigillo blu.
- Passaporto, pagine Regioni, Geografia e Tipi di locale: la frase sotto il titolo finisce con "Solo visite verificate." (una riga sola, per non spingere in basso i timbri).
- Home e foglio "Visita segnata": "10 / 20" ora è "10 / 20 visite".

**Come l'ho provato.** Solo `?demo`, 360 e 390 px, tema chiaro e scuro: riga in Stats, copertina e pagina Regioni leggibili, nessuna sovrapposizione. Typecheck e test:data ok.

**Da controllare tu dal telefono.**
1. Stats: sotto i tre numeri c'è la riga che spiega Verificati e Regioni.
2. Passaporto: la copertina dice che alcuni timbri vogliono le visite col sigillo blu; aperto, "Regioni" dice "Solo visite verificate."
3. Home: a destra della barra c'è "10 / 20 visite" (con i tuoi numeri).

## Foglio "Visita segnata" e voto: più semplici e leggibili

**Causa.** Subito dopo "Segna visita" compariva un foglio pieno di domande: due pulsanti ("Dentro" / "McDrive") senza spiegazione, quattro righe di stelle quasi invisibili e troppo piccole (26×29 px) e la frase "Vota tutte le categorie per salvare", che parlava di salvare e dava l'idea di un obbligo.

**Cosa ho cambiato.**
- Il foglio ora mostra solo "Visita segnata!", il progresso verso il livello, il pulsante "Com'è andata? Dai un voto", "Cambia data" e "Fatto": si chiude con un tocco.
- Il voto si apre solo se lo vuoi (tocchi "Dai un voto"); dentro, "Dentro il locale / Al McDrive".
- Le stelle sono più grandi (26 px, area di tocco 34×43 px) e anche quelle vuote si vedono (grigio chiaro).
- La frase sotto è "Tocca le stelle di ogni riga per dare il voto." (niente "salvare").
- Vale per tutti i punti dove c'è il voto (Vota / Cambia voto dalla card, Dettaglio), perché usano lo stesso modulo.

**Come l'ho provato.** Solo `?demo`, 360 e 390 px, tema chiaro e scuro: foglio chiuso, voto aperto, voto completo con 4 stelle e "Fatto". Typecheck e test:data ok.

**Da controllare tu dal telefono.**
1. Segna una visita: il foglio è corto, c'è "Fatto" subito visibile in basso.
2. Tocca "Com'è andata? Dai un voto": le stelle si vedono bene anche vuote e si toccano facile.
3. "Vota" dalla card di un ristorante visitato: stesso modulo, stesse stelle.

## Provato sul telefono (28/12/2026)

Dal telefono con `?demo`: Home (pulsante "Segna una visita", posizione spenta), foglio "Visita segnata" e voto con le stelle, Stats e Passaporto (riga su Verificati/Regioni, copertina, pagine Visite e Verificate, riquadro del timbro), Mappa e Lista (barra in alto e pulsante di posizione): tutto ok.

Aperto, non ancora sistemato: nella Lista a 360 px la fila "Distanza / A–Z / Recenti" è tagliata a destra (si vede "A-" e non "Recenti").

## Lista: "Distanza / A–Z / Recenti" tutti visibili

**Causa.** Il filtro delle regioni e i tre ordinamenti stavano sulla stessa riga: su un telefono stretto non c'era posto e "Recenti" restava fuori dallo schermo (si vedeva "A-"), senza nessun segno che si potesse scorrere.

**Cosa ho cambiato.** "Tutte le regioni" ha una riga sua, a tutta larghezza; sotto, i tre ordinamenti si dividono la riga in parti uguali.

**Come l'ho provato.** Solo `?demo`, 360 e 390 px, tema chiaro e scuro: le tre voci stanno dentro lo schermo (a 360 px finiscono a 335 px). Typecheck ok.

**Da controllare tu dal telefono.** Mappa → icona lista: sotto "Tutte le regioni" ci sono "Distanza", "A–Z" e "Recenti", tutti e tre visibili.

## Lista senza posizione: ordine A–Z, e si vede

**Causa.** Senza la posizione del telefono "Distanza" restava la scelta, ma spenta: nessuno dei tre ordinamenti risultava acceso e la lista restava nell'ordine del file (per regione), senza un motivo visibile.

**Cosa ho cambiato.** Finché la posizione non c'è, la lista è in ordine alfabetico e "A–Z" risulta scelto. Quando arriva la posizione torna da sola a "Distanza" (se era quella la scelta).

**Come l'ho provato.** Solo `?demo` (dove la posizione non c'è), 360 px: "A–Z" acceso, lista che parte da Abbiategrasso, Acireale, Acqui Terme. Typecheck ok.

**Da controllare tu dal telefono.**
1. Con la posizione spenta: nella lista è acceso "A–Z" e i nomi sono in ordine alfabetico.
2. Con la posizione accesa: è acceso "Distanza" e in cima c'è il McDonald's più vicino.

## Feste: un tocco salta quella in corso

**Causa.** Quando una visita porta insieme un nuovo livello, una regione completata e dei timbri, le feste vanno una dopo l'altra: livello fino a ~8 s, regione ~8,4 s, timbri 3,4–5,2 s, più le pause. Nel caso peggiore ~23 secondi in cui non si poteva toccare niente.

**Cosa ho cambiato.** Durante una festa grande (livello, regione, timbri) un tocco in qualsiasi punto la chiude e passa alla prossima in coda; in alto compare la scritta "Tocca per saltare". La pioggia leggera di una visita normale non cambia (non blocca niente). Le feste restano uguali per chi le guarda fino in fondo.

**Come l'ho provato.** Solo `?demo`, con il pannello di prova delle feste: livello 12 + regione + 3 timbri in coda; tre tocchi e sono finite in 4,5 s, ognuno passa alla festa successiva. Scritta leggibile a 360 e 390 px, tema chiaro e scuro (non coperta dalla scatola di patatine). Typecheck ok.

**Da controllare tu dal telefono.**
1. Home, pulsante 🎆 in basso a sinistra (solo nel server di prova) → "12", poi "Regione", poi "3 timbri", e chiudi il pannello con la X.
2. In alto c'è "Tocca per saltare": tocca lo schermo, passa alla festa successiva; dopo tre tocchi è tutto finito.

## Livello 12: Big Mac dorato con la corona

**Causa.** L'ultimo livello ("Leggenda del Drive", 800 McDonald's) aveva come icona il McToast, il disegno più semplice, mentre il Big Mac stava al livello 8: non si capiva che il 12 è il traguardo finale.

**Cosa ho cambiato.**
- Il livello 12 prende il Big Mac, con un alone dorato e la corona del passaporto nell'angolo (nessun disegno nuovo); il livello 8 prende il McToast.
- Un solo componente (`LevelIcon`) disegna l'icona del livello ovunque: testata, Home, Profilo, Strada dei livelli, Amici, avvisi e festa del nuovo livello. Così corona e alone compaiono dappertutto allo stesso modo.
- Nella Strada dei livelli, finché il 12 è bloccato, icona e corona sono sbiadite insieme.

**Come l'ho provato.** Solo `?demo`: festa "Livello 12 raggiunto!" (Big Mac con corona) e fondo della Strada dei livelli (livello 8 McToast, livello 12 Big Mac dorato sbiadito). Typecheck e test:data ok.

**Da controllare tu dal telefono.**
1. Profilo → Strada dei livelli, in fondo: il livello 12 ha il Big Mac con la corona; il livello 8 il McToast.
2. Pulsante 🎆 → "12": nella festa l'icona è il Big Mac con la corona.

## Versione 2.0 e popup delle novità

**Cosa ho cambiato.** Versione 2.0 (package.json, package-lock.json) e nuova voce in cima a `src/data/changelog.ts`, che dopo l'aggiornamento compare nel popup "Novità nell'app" e nel Profilo. Tre punti, scritti per chi usa l'app:
1. McDonaldz 2.0: tutta rifatta, più semplice, in chiaro e in scuro; dalla Home si segna una visita con il pulsante giallo.
2. Passaporto più ricco (pagine Visite e Verificate); regioni, geografia e tipi di locale vogliono le visite col sigillo blu; i timbri già presi restano.
3. Voto facoltativo dopo una visita ("Dai un voto"); le feste si saltano con un tocco.

Data della voce: 2026-12-28. Se la pubblicazione avviene un altro giorno, aggiornarla.

**Come l'ho provato.** Solo `?demo`, 360 e 390 px, tema chiaro e scuro: il popup sta nello schermo con "Ho capito" visibile. Test delle versioni (test-changelog) e typecheck ok.

**Da controllare tu dal telefono.** Il popup compare solo a chi aveva una versione precedente: lo vedrai dopo la pubblicazione. Leggi i tre punti e dimmi se il tono va bene.
