# McDonaldz Tracker · Design guide (v2, con le decisioni sul codice esistente)

PWA mobile-first (min 360px, ottimizzata per iPhone installata) per un gruppo di amici: segnare i McDonald's d'Italia visitati (834), verificarli col GPS, sbloccare timbri/regioni/livelli, gareggiare in classifica. Non è collegata a McDonald's: **niente loghi o marchi ufficiali**. Italiano, tono giocoso, testi brevi, zero tecnicismi.

Le schermate di riferimento sono in `design/reference/*.html` (stili inline, apribili nel browser; copiare valori e struttura, non la tecnica). Questo file ha la precedenza. I dati nelle schermate sono **esempi**: non copiarli (Montecatini · 18 km, Paola, date, regole d'esempio).

## Stack e vincoli tecnici (dal codice esistente)

- React 18 + TypeScript + Vite + Tailwind 3, zustand, IndexedDB + Supabase, PWA su GitHub Pages. Nessun router: una scheda alla volta in `App.tsx`.
- **Token per significato** come variabili CSS esposte in `tailwind.config` (bg, surface, surface-2, line, text, muted, red, yellow, green, blue…), con valori per scuro e chiaro. Niente più `bg-white dark:bg-gray-900` sparsi.
- **Font inclusi nell'app** (Fredoka per i titoli, **Inter** per il testo), **icone a linea con `lucide-react`** (incluse nel pacchetto): tutto deve funzionare offline.
- Creare componenti base condivisi: `Button`, `Chip`, `Segmented`, `Card`, `Sheet`, `ProgressBar`, `Header`, `BottomNav`.
- Riusare ciò che esiste (McdonaldCard, StatusFilter, RegionSheet, VerifiedBadge, Passport/Stamp, ItalyMap, RegionAlbum/RegionSticker, shareCard, LevelRoadmap, InviteButton, InstallPrompt, levelInfo(), foodTheme). Cambia l'aspetto, non la logica.
- Pubblicazione: ramo `redesign`, anteprima su indirizzo separato (account di prova), **un'unica uscita 2.0**. Mai mischiare i due stili in produzione.

## Principi

1. **Un posto solo per ogni cosa.**
   - progresso e prossimo livello → Home (un solo numero grande);
   - dettaglio visitati/verificati/regioni, passaporto, album → Stats;
   - livelli → Strada dei livelli (il Profilo rimanda, non ripete);
   - ristoranti → Mappa/Lista (stesso set di filtri, stesso stato nello store);
   - scontrino → solo come immagine nel foglio Condividi.
2. **Icone a linea per il funzionale, illustrazioni per il premio.** I 13 disegni cibo esistenti (FoodIcon) e le emoji personalizzate compaiono in celebrazioni, schede vuote, onboarding, toast e piccoli accenti ("Ultima visita", "Sfida un amico"). Mai al posto di navigazione, stati o filtri. **Mai emoji di sistema**.
3. **Il gesto principale è giallo.** Un solo bottone giallo per schermata.
4. **Segnare una visita è un tocco solo.** Il tocco su "Segna visita" segna subito e la verifica GPS parte da sola in sottofondo (come oggi). Niente schermata obbligatoria in mezzo.
5. **Posizione mai mostrata né condivisa.** Agli amici solo numeri e traguardi, mai voti né email. Dirlo dove serve (slide verifica, accesso, condivisione).
6. **Mai parlare di "salvataggi" o "backup".**

## Token

### Colori (riferimento: tema scuro)

| Token | Valore | Uso |
|---|---|---|
| bg | `#150F0F` | sfondo app |
| surface | `#221918` | card, campi (nav `#1B1313`) |
| surface-2 | `#2D2220` | chip, pulsanti secondari, voce attiva nav |
| line | `#3D2E2B` | bordi 1px |
| text | `#FBF3EA` | testo principale |
| muted | `#C4B0A7` | testo secondario |
| red | `#CC2318` | header, hero, accenti con testo bianco (il rosso brand `#DA291C` solo per grafica senza testo) |
| red-deep | `#A81C14` | fine gradiente rosso, passaporto |
| red-light | `#FF8A7A` | testo/link rosso su fondo scuro |
| yellow | `#FFC72C` | CTA principale, stato attivo, barre; testo sopra `#2A1A00` |
| green | `#4CD68B` | stato "visitato" |
| blue | `#5B9BFF` | stato "verificato" (gradiente `#A8CCFF → #2F6BE0`, glow `rgba(91,155,255,.8)`) |

### Tema chiaro (obbligatorio: l'app funziona in chiaro e scuro)

Stessi token per significato, valori diversi. Le schermate di riferimento in chiaro sono `design/reference/*Chiaro.html` (tutte le schermate dell'app; onboarding, accesso, nome e password restano rosse in entrambi i temi). Sistema/Chiaro/Scuro restano nel Profilo.

| Token | Scuro | Chiaro |
|---|---|---|
| bg | `#150F0F` | `#FFF8F0` |
| surface (card, campi, nav) | `#221918` | `#FFFFFF` |
| surface-2 (chip, secondari) | `#2D2220` | `#F5EBE0` |
| line | `#3D2E2B` | `#E8DACB` |
| text | `#FBF3EA` | `#2A1D1B` |
| muted | `#C4B0A7` | `#6B574F` |
| red-light (testo/link rosso) | `#FF8A7A` | `#C0281B` |
| green (testo/stato) | `#4CD68B` | `#1F9D55` (spunta bianca) |
| blue (testo/stato) | `#5B9BFF` | `#2F6BE0` |
| segmento attivo | `#4A3834` | `#F3E3D3` |
| traccia barre | `#3A2E2B` | `#EADFD3` |
| nav: voce attiva | pillola `#2D2220`, giallo | pillola `#FBE4DD`, rosso `#CC2318` |
| barra di avanzamento (fill) | giallo | rosso `#CC2318` (nella hero rossa resta gialla) |
| badge livello attuale: glifo | giallo | rosso `#CC2318` (anello giallo) |
| carte evidenziate (nuovi, "TU") | `#2E2212` | `#FFF1CC` |
| mappa: terra / acqua / parchi / strade | `#241C1B` / `#17262D` / `#1E2B22` / `#3A2E2B` | `#EFE6DA` / `#CFE3EE` / `#D4E6CF` / bianco |

Invarianti nei due temi: header rosso, hero rossa, copertina del passaporto, bottone giallo con testo `#2A1A00` e ombra piena, sigillo blu lucente, pin. Tutti i testi ≥ 4.5:1 su sfondo chiaro: per questo il giallo non si usa mai come colore di testo in chiaro.

Onboarding/accesso: gradiente verticale `#D42A1C → #A81C14` + pattern di icone cibo a linea bianca al 15% (tile 104px).

Contrasto testo ≥ 4.5:1 (3:1 da 24px). Stati distinguibili anche per forma: da visitare = anello vuoto, visitato = cerchio pieno con spunta, verificato = sigillo scalloppato lucido.

### Tipografia

- **Titoli, numeri grandi, nomi:** Fredoka 500/600/700.
- **Testo:** Inter 400/500/700 (già nel progetto).
- **Scontrino:** font monospazio (DM Mono nel riferimento; usare una mono di sistema o inclusa).
- Scala: hero 64 · titolo pagina 30–34 · titolo sezione 21 · nome card 18–19 · testo 15–17 · secondario 14 · etichette 12–13 (maiuscolo, letter-spacing .1–.14em). Minimo 12px.

### Forme, spazi, tocco

- Raggi: hero 26 · card 22 · bottoni/campi 16–18 · chip/barre 999.
- Padding pagina 20; gap sezioni 20–24; gap elementi 8–12.
- **Target minimo 44px** (primari 52–56). Il bottone giallo ha ombra piena `0 6px 0 #B8860B` e si schiaccia al tap.
- Header rosso (36px di safe-area + riga da 44) con pillola profilo. Nav inferiore a 4 voci (Home, Mappa, Stats, Amici): attiva = pillola surface-2 + icona/etichetta gialle. Nessuna barra di stato finta.

### Icone

Funzionali: `lucide-react` (stroke 2, 24px). **Livelli: usare i 13 disegni FoodIcon esistenti** per tutti i 12 livelli; dal design si prendono solo gli stati del badge: attuale = bordo giallo, sbloccato = rosso pieno, prossimo = bordo tratteggiato, bloccato = scuro con lucchetto.

## Componenti ricorrenti

- **Hero progresso (Home):** card rossa, numero 64px, "McDonald's visitati su 834 in Italia", barra gialla verso il prossimo livello (`levelInfo()`: soglia e quanto manca), riga "Mancano N visite a …". Mai la % sul totale.
- **Card ristorante (carosello e righe):** nome Fredoka, città/indirizzo, chip distanza, stato (icona + etichetta), bordo tinto per stato. Da visitare → bottone giallo "Segna visita" (tocco unico); altrimenti "Sulla mappa". Il tocco sul corpo della card apre il **Dettaglio**.
- **Filtri:** Tutti, Da visitare, Visitati, Verificati, **Nuovi** (dato `isNewlyAdded`).
- **Interruttore Mappa/Lista:** due icone in un contenitore, attivo giallo.
- **Pin mappa:** goccia con bordo bianco; rosso (da visitare), verde con spunta (visitato), blu **lucente** (glow, riflesso, scintilla) per verificato; selezionato ingrandito con anello giallo; cluster come oggi; marker nuovi come oggi.
- **Scheda ristorante sulla mappa:** scheda fissa in basso al posto del popup Leaflet, con "Segna visita" e indicazioni; mantenere "×N visite" se esiste.
- **Barre di avanzamento:** altezza 10–12, track scuro, fill giallo (rosso nel percorso), `role="progressbar"`.

## Schermate

1. **Home:** hero progresso → "Ultima visita" → "Vicino a te" → card "N nuovi McDonald's" → bottone "Tutti i ristoranti" (apre la Lista). "Esplora tutti" esce dalla Home.
2. **Mappa:** mappa a tutto schermo, in alto ricerca + interruttore Mappa/Lista, sotto i filtri; scheda del ristorante in basso. Ricerca e filtri condivisi con la Lista tramite lo store (oggi la mappa ha un filtro locale: va spostato nello store).
3. **Lista:** stessa testata + menu regione (RegionSheet) + ordinamento (Distanza / A–Z / Recenti) + righe ristorante.
4. **Segna visita (flusso):**
   - tocco su "Segna visita" → visita segnata subito, verifica in sottofondo se l'utente è al ristorante;
   - compare il foglio **"Visita segnata!"**: progresso verso il livello, voto facoltativo (categorie Dentro/McDrive già esistenti, con l'interruttore), "Cambia data" (non disponibile per le visite verificate, la cui data è fissa), "Fatto";
   - **Dettaglio ristorante** (tocco sulla card): da visitare → stato, "Portami lì", spiegazione del sigillo blu, CTA "Segna visita"; visitato/verificato → sigillo grande con data (fissa se verificata), voto, numero visite, "Segna un'altra visita".
5. **Stats ("portafoglio"):** tre numeri (Visitati, Verificati, Regioni) → selettore **Passaporto | Album**. Passaporto: copertina e pagine che si sfogliano (traguardi dentro il passaporto, 25 timbri). Album: legenda argento/oro/diamante, mappa d'Italia e figurine (riusare ItalyMap e RegionAlbum). Pulsante condividi in alto. Rimuovere la lista regioni con barre. La scheda amico riusa Passaporto e Album.
6. **Condividi:** foglio con l'anteprima dell'immagine dello scontrino (shareCard), "Condividi" / "Salva come immagine" (su iPhone installata passa dal foglio di condivisione del sistema, non scarica file), nota privacy. Solo numeri.
7. **Amici:** classifica con selettore Visitati / Verificati / Regioni finite, riga personale con tag "TU", medaglie **disegnate** (non emoji), card "Sfida un amico" (InviteButton). Scheda amico come oggi coi nuovi token.
8. **Profilo:** testata avatar/nome/livello; link "Strada dei livelli"; account (email, username + Salva, password, Esci, Elimina account); aspetto; app (installata, versione, aggiornamenti, guida). Nessun conteggio ripetuto.
9. **Strada dei livelli** (schermata a sé, oggi LevelRoadmap nel Profilo): percorso verticale sinuoso in SVG; attuale grande con "Sei qui", tratto percorso giallo, prossimo con barra, bloccati "???" con soglia (5, 15, 30, 50, 80, 120, 180, 260, 380, 550, 800; nomi dei livelli dal 3 in poi come in `foodTheme.ts`).

### Ingresso (in ordine)

Onboarding a 4 slide (Benvenuto → Segna i Mc → Se sei lì vale di più, con frase privacy e "Attiva la posizione" con messaggio prima di quello di sistema → Timbri, regioni e livelli; "Salta", "Indietro" ad alto contrasto) → **Accesso** → **Scegli il nome** (passo 1 di 2, anteprima "Così ti vedono") → **Scegli una password** (passo 2 di 2) → Home.

- **Accesso:** Google (pulsante ufficiale), email e password con etichette visibili e occhio. **Il flusso del codice via email resta** (primo accesso dopo invito/approvazione, password dimenticata, invito) come link piccolo sotto "Entra": "Prima volta o password dimenticata?". Non eliminarlo.
- **Password:** solo il minimo di 8 caratteri già esistente (una sola spunta). Nessuna regola nuova.
- Il banner di installazione PWA (InstallPrompt) resta com'è.

## Segnaposto da sostituire (non inventare)

- Disegni/emoji personalizzati e FoodIcon: usare quelli veri; nel riferimento sono figurine con icone a linea.
- Mappa: Leaflet/OSM esistente. Mappa d'Italia e sagome regioni: SVG esistenti.
- Logo "G" di Google: pulsante ufficiale.
- Categorie di voto: quelle già presenti nell'app (nel riferimento c'è un riquadro tratteggiato).
- Nel file Stats il `{{ t.label }}` è solo il segnaposto del selettore Passaporto | Album.

## Come lavorare

**Un passo alla volta. Dopo ogni passo fermarsi e aspettare l'ok esplicito dell'utente prima di proseguire.** Mai due passi insieme. Commit dopo ogni passo, con un messaggio che dice cosa cambia.

Ordine:

1. token e base (colori, componenti, icone)
2. header e nav
3. Home
4. **font inclusi nell'app** (passo a parte, vedi sotto)
5. **Lista** (ricerca e filtri nello store condiviso, ordinamento, menu regione; il bottone "Tutti i ristoranti" della Home la apre)
6. **Mappa** (interruttore Mappa/Lista, pin, scheda fissa in basso al posto del popup)
7. Segna visita (foglio "Visita segnata" e Dettaglio)
8. Stats e Condividi
9. Amici
10. Profilo e Strada dei livelli
11. Ingresso (onboarding, accesso, nome, password)
12. illustrazioni personalizzate e pulizia delle emoji di sistema
13. controllo finale e uscita 2.0 col changelog

I passi ad alto rischio (Mappa, Segna visita, Ingresso) vanno provati sul telefono prima di proseguire. Prima di toccare il codice in questi passi: dire cosa si intende cambiare e come lo si proverà, e aspettare l'ok.

### Regole di lavoro

- **Font inclusi davvero:** Inter e Fredoka (woff2, solo latin, solo i pesi usati) in `public/fonts/`, caricati in locale e precaricati dal service worker, verificati con cache svuotata e telefono in modalità aereo. DM Mono solo se l'immagine dello scontrino (shareCard) la usa; altrimenti un font monospazio di sistema. Niente caricamento da Google Fonts.
- **Non toccare la logica:** store, servizi (account, sync, db), `supabase/`, regole di visite, verifica, timbri, amici e sincronizzazione restano com'è, salvo quanto dichiarato esplicitamente in un passo (es. spostare ricerca e filtri nello store per la Lista).
- **Prove sul telefono senza toccare i dati veri:** usare un account di prova o dati finti. Con l'account reale si guarda soltanto: niente "Segna visita".
- **Stato intermedio:** le pagine non ancora rifatte restano con lo stile vecchio sotto il nuovo header e la nuova nav. È accettato, perché la 2.0 esce in un colpo solo e non si pubblica nulla a metà.
- **Tema:** ogni schermata va controllata in scuro e in chiaro (e con "Sistema").
