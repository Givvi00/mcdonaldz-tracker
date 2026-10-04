# Controllo 2.0

Lavoro autonomo sui passi rimasti del redesign (ramo `redesign`, mai `master`). Un commit per passo. Per ogni passo:
cosa è cambiato, cosa è stato saltato (e perché), come provarlo dal telefono.

In cima i passi ad alto rischio (provarli per primi): **Mappa**, poi **Segna visita**, poi **Ingresso**.

Indirizzo normale: `http://192.168.1.180:5180/mcdonaldz-tracker/` (i tuoi dati veri — solo guardare, mai "Segna visita").
Indirizzo di prova, senza toccare i dati veri: `http://192.168.1.180:5180/mcdonaldz-tracker/?demo`.

---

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
