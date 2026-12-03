# PRD — Alice NowHere Project

## Problema originale
"questo è il codice che ho già per il mio sito web/blog. Vorrei innanzitutto che l'albania fosse colorata #ef4db4, altrimenti non si distingue dal resto della cartina. si deve capire che è cliccabile." (+ codice homepage TanStack Router).
Poi: "rendi la pagina sull'Albania modificabile una volta che il sito sarà pubblicato. Ho bisogno di un pulsante che vedo solo io per aggiungere e scrivere articoli, devono essere modificabili con immagini, caratteri di testo, colori, video, musica."
Poi piano approvato: "Paesi, zaini per viaggio e link affiliati" (paesi gestiti dall'area autrice, zaino per paese a sezioni, PDF, link affiliati, avviso automatico).

## Architettura
React (CRA) + react-router, framer-motion, lenis, d3-geo + topojson-client, i18n-iso-countries (nomi in italiano), TipTap v3, jsPDF. FastAPI + MongoDB. JWT cookie, un solo admin da .env. File su Emergent Object Storage via /api/files/{path}.
Collezioni: users, articles (country=slug), countries, pages (slug "cosa-porto-con-me" o "zaino-<paese>", sections[]), settings (affiliate_notice), files.

## Persona
- Alice (autrice/admin). Lettori senza account.

## Implementato
- 2026-12-03: Home, mappa, logo, titolo tricolore, marquee, editor articoli (testo ricco, foto, video, mp3, YouTube/Spotify, gallerie con didascalie e schermo intero), area autrice /accesso.
- 2026-12-03: Paesi visitati (/scrivi/paesi): aggiunta da elenco mondiale in italiano + lettera, copertina, frase, nascondi; mappa e fila A–Z automatiche; pagina /:paese con articoli; /:paese/:articolo.
- 2026-12-03: "Cosa porto con me" con schede paesi + intro; zaino /:paese/zaino a sezioni (default Vestiti, Tecnologia, Documenti, Salute, Varie), oggetti con foto/nota/link affiliato, spunte per paese e per sezione nel browser, PDF con link cliccabili.
- 2026-12-03: Link affiliati nel testo (rel sponsored, icona), riquadro "Prodotti consigliati", avviso automatico modificabile.

- 2026-12-03: Conteggio clic sui link affiliati (testo, prodotti consigliati, zaino; esclusi i clic dell'autrice) con pagina /scrivi/statistiche (7/30 giorni/sempre). Ricerca racconti dalla lente nel menu (anche Ctrl/Cmd+K), su titolo, introduzione e testo di tutti i paesi.

## Backlog
- P1 (Fase 2): anteprima social articoli/zaini
- P2 (Fase 3): newsletter reale, versione inglese, zaino "ideale"
