# Vesper Drift — piano di sviluppo

**Proposta del 16 dicembre 2026.** Vesper Drift è il titolo di lavoro di uno sparatutto arcade a scorrimento orizzontale per browser. L’idea è riprendere la risposta immediata dei comandi e il ritmo del classico Nokia, con ambienti da diorama, luci atmosferiche e sprite nitidi. La proposta sviluppa una nuova navicella, nuovi nemici, nuovi livelli e una propria identità visiva e sonora.

![Concept originali del canyon industriale e del cantiere notturno](vesper-drift-concept.png)

**Sopra — Gola di Rame.** Il sole basso separa le silhouette dei tralicci. Tre droni entrano da destra e la corsia centrale lascia spazio alla schivata. **Sotto — Cantiere di Marea.** Le luci calde si riflettono sull’acqua e i tre emettitori del boss anticipano l’attacco. Le due scene formano una tavola illustrata generata come concept. In gioco ciascuna occuperebbe un’inquadratura 16:9 autonoma. La barra della bozza è indicativa e l’HUD del prototipo mostrerà vite, carica speciale e punteggio.

## Space Impact sul Nokia 3310

Il manuale del 3310 riporta il gioco tra i titoli preinstallati. La registrazione di un 3310 mostra otto segmenti, indicizzati nella descrizione da 0:03 a 9:37. Il manuale del Nokia 3361 documenta movimento verticale e orizzontale e avanzamento dopo aver sconfitto i nemici. È una fonte primaria per quel modello, quindi i relativi comandi vanno letti come riscontro sulla famiglia di giochi. [Manuale Nokia 3310, menu giochi](https://manuals.sterremuur.nl/Diversen/Phone/3310_usersguide_nl.pdf#page=91) · [Registrazione e capitoli su 3310](https://www.youtube.com/watch?v=22k8dshnAv0) · [Manuale Nokia 3361, sezione Space Impact](https://altehandys.de/downloads/man-no-3361.pdf#page=123)

Il ciclo di gioco combina scorrimento automatico, movimento sui due assi, tiro ordinario, attacchi speciali consumabili, raccolta di bonus, ondate e scontri di fine livello. Le fonti secondarie citano anche vite extra e punteggi. I nomi e gli effetti delle armi cambiano tra le descrizioni della serie e dei progetti amatoriali. Danni, cadenze, hitbox, punteggi e composizione delle ondate del 3310 restano da accertare. Per Vesper Drift questi parametri saranno tarati con prove di gioco. [Panoramica della serie](https://en.wikipedia.org/wiki/Space_Impact) · [Scheda amatoriale delle meccaniche](https://nokia.fandom.com/wiki/Space_Impact) · [Descrizione di Space Impact Web](https://github.com/sidsinr/Space-Impact-Web#readme)

### Codice pubblico e provenienza

La ricerca non ha individuato una pubblicazione ufficiale del sorgente Nokia. Ho controllato alberi e metadati GitHub dei quattro repository qui sotto. Nessuno espone una licenza di riuso del proprio codice. I repository servono come riferimenti tecnici e il prototipo avrà un’implementazione indipendente.

| Repository | File e meccaniche da studiare | Applicazione al piano |
|---|---|---|
| petrel2015 | `js/engine.js` per simulazione a passo fisso, `js/behaviors.js` per movimento, attacco e formazioni, `js/render.js` per Canvas, file JSON per i contenuti. Il README descrive 14 livelli nel proprio progetto. | Separare regole, presentazione e dati delle ondate. [Sorgenti e nota di licenza](https://github.com/petrel2015/space-impact) |
| sidsinr | `game.js` e HTML/CSS. Il README documenta otto livelli, boss, tiro normale, tre speciali limitate, HUD, pausa e pulsanti touch. | Confrontare ergonomia touch e informazioni in partita. [Repository](https://github.com/sidsinr/Space-Impact-Web) · [Demo](https://sidsinr.github.io/Space-Impact-Web/) |
| Codewithhaider29 | `App.tsx`, `constants.ts`, `types.ts`. Il README descrive React, TypeScript, Canvas, difficoltà e salvataggio locale. L’albero conferma la presenza dei file TSX citati. | Esaminare la gestione di difficoltà, pausa e record nel browser. [Repository](https://github.com/Codewithhaider29/Space-Impact-Nokia-3310) |
| NabilRaiyan | `player.py`, `enemy.py`, `boss.py`, `scoreboardAndLevel.py` e `main.py`. Progetto in Python/Turtle con movimento verticale e boss. | Esempio di suddivisione delle responsabilità. [Repository](https://github.com/NabilRaiyan/Space-Impact) |

## Direzione artistica da Octopath Traveler

Square Enix e Acquire combinano pixel art bidimensionale, ambienti 3D e trattamento moderno della luce. Nell’intervista a Epic, Acquire descrive l’aggiunta di luci puntiformi agli effetti di combattimento. La galleria ufficiale e la brochure italiana mostrano come i piani della scena, le ombre e l’illuminazione selettiva guidino l’occhio. [Pagina HD-2D di Square Enix](https://www.jp.square-enix.com/octopathtraveler/about/) · [Intervista ad Acquire](https://www.unrealengine.com/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true?lang=en-US) · [Brochure italiana con screenshot](https://www.nintendo.com/eu/media/downloads/country_support_4/it_17/Brochure_OCTOPATH_TRAVELER.pdf#page=3) · [Press Hub del primo gioco](https://press.fr.square-enix.com/OCTOPATH-TRAVELER)

| Tecnica visiva | Traduzione per lo sparatutto |
|---|---|
| Sprite pixel art in uno spazio profondo | Inquadratura laterale stabile e piano di combattimento 2D. Risoluzione logica 480 × 270. Livrea avorio e petrolio per la navicella da circa 36 × 22 px, droni scuri da 24–40 px e boss modulare da circa 112 × 96 px. |
| Diorama con elementi a varie distanze | Cielo, silhouette lontane, strutture medie e quinte ai bordi. Velocità iniziali dei piani pari a 0,10×, 0,28×, 0,60× e 1,15× rispetto allo scorrimento. Usare PNG con alpha e luci incorporate per la prima prova. |
| Luce locale e profondità di campo | Foschia tra i piani, luci calde su industria e rocce, riflessi sul cantiere. Sfocatura leggera preparata nelle texture lontane o nelle quinte. Bagliore contenuto sulle sorgenti luminose. |
| Leggibilità durante l’azione | Raffiche del giocatore ciano e allungate, colpi ostili arancioni e circolari, pickup a rombo. La forma distingue i segnali anche a colori attenuati. HUD nitido e telegraph leggibile per forma e movimento. |
| Composizione dei fondali | Gola di Rame con strutture minori in primo piano e silhouette desaturate dietro la corsia. Cantiere di Marea più freddo e con pochi punti arancioni. Ridurre la densità delle finestre luminose vicino alle traiettorie dei colpi. |

### Asset riutilizzabili

| Uso | Pacchetto e licenza dichiarata | Adattamento proposto |
|---|---|---|
| Navicella, droni, proiettili, prototipo completo | **Warped Space Shooter**, Ansimuz, CC0. Include sprite di nave e nemici, asteroidi, fondali in loop e un esempio Godot. [Scheda dell’autore](https://opengameart.org/content/warped-space-shooter) · [Demo](https://ansimuz.itch.io/warped-space-shooter) | Prima scelta per un prototipo laterale coerente. Ridisegnare la silhouette definitiva della navicella attorno al concept avorio e petrolio. |
| Navicella alternativa | **Void Main Ship**, Foozle e David, CC0. Motori, scudi e armi animati con sprite sheet e sorgenti Aseprite. [Scheda e anteprime](https://foozlecc.itch.io/void-main-ship) | Provare la densità dei pixel e l’orientamento rispetto alla vista laterale prima di adottarla. |
| Nemici e VFX | **Void Fleet Pack 1**, Foozle e David, CC0. Otto navi animate e cinque proiettili. [Scheda e anteprime](https://foozlecc.itch.io/void-fleet-pack-1) | Buona alternativa per verificare ruoli e silhouette. Allineare direzione, scala e palette. |
| Ambienti orbitali | **Void Environment Pack**, Foozle e David, CC0. Fondali a strati, pianeti e asteroidi. [Scheda e anteprime](https://foozlecc.itch.io/void-environment-pack) | Usare i piani lontani per l’avvicinamento al cantiere. |
| Strutture e quinte | **Sideview Sci-Fi**, **Warped Sci-Fi Lab** e **Bulkhead Walls Hangar**, Ansimuz, CC0. [Collezione](https://opengameart.org/node/97292) · [Laboratorio](https://opengameart.org/content/warped-sci-fi-lab) · [Hangar](https://lpc.opengameart.org/content/bulkhead-walls-hangar) | Comporre travi, paratie e luci dei primi piani. Il terreno di Gola di Rame e il cantiere allagato richiedono interventi d’illustrazione. |
| Canyon e dune | **Desert Moon Background**, Emcee Flesher, pagina marcata CC BY 4.0 e con crediti separati per gli strati. [Scheda e crediti](https://opengameart.org/node/150396) | Seconda scelta per studiare la parallasse. Conservare attribuzioni e licenze dei livelli effettivamente utilizzati. |
| Boss finale con tre emettitori | Sprite originale a moduli, con corpo, tre bocche di fuoco, effetti di carica e danno. | I kit fungono da segnaposto. Pianificare animazioni di riposo, carica, fuoco, danno e distruzione. |

I pacchetti coprono il materiale pixel art di base. La resa da diorama dipende da composizione, stratificazione e luce. Per ogni asset adottato, registrare autore, URL, licenza, file importati e modifiche. I pacchetti sono stati valutati sulle schede pubbliche e sulle anteprime disponibili. La messa in scena e la compatibilità dei singoli file richiedono una prova nel motore.

## Architettura browser

**Scelta proposta — TypeScript, Vite e Phaser 4.3, con WebGL e profilo grafico leggero.** Phaser gestisce scene, sprite, input, camere e scorrimento dei fondali. La simulazione resta TypeScript puro e si aggiorna a 60 passi al secondo. Vite produce file statici pubblicabili. Per la prima demo usare fondali prerenderizzati, parallasse e luce additiva limitata. Se la prova visiva evidenzia un bisogno di geometria o luce dinamica, valutare in una singola scena World3D di Phaser e confrontarlo con lo stesso fondale prerenderizzato. Un renderer Three.js con camera ortografica darebbe più controllo sui diorami 3D, con più lavoro di integrazione e profiling. [Release Phaser](https://phaser.io/download/release/v4.3.0) · [Guida pixel art](https://github.com/phaserjs/phaser/blob/master/docs/Phaser%204%20Pixel%20Art%20Guide/Phaser%204%20Pixel%20Art%20Guide.md) · [Esempio TileSprite](https://phaser.io/oss/examples/v4.1.0/game%20objects/tile%20sprite/view/example-canvas) · [World3D](https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released) · [Three.js](https://threejs.org/docs/pages/OrthographicCamera.html) · [Deploy statico Vite](https://vite.dev/guide/static-deploy.html)

| Modulo | Responsabilità |
|---|---|
| Simulazione | Movimento a quattro direzioni, proiettili, danni, hitbox, vite e punteggio. Collisioni semplici e controllo del segmento di movimento per proiettili veloci. Limite ai passi di recupero per frame. |
| Contenuti | JSON validato al caricamento con ondate programmate, punti d’ingresso, parametri delle traiettorie, attacchi e fasi del boss. Pattern iniziali lineare, sinusoidale e attacco mirato. |
| Rendering | Posizioni arrotondate al rendering, filtro nearest per gli sprite, adattamento 16:9 con bande se necessario. Disattivare luci dinamiche e limitare particelle nel profilo leggero. Verificare anche la resa quando lo scaling intero è impraticabile su mobile. |
| Comandi e interfaccia | Frecce o WASD, Spazio per il fuoco, X per lo speciale, Esc per pausa. Su touch, pad a sinistra e due pulsanti a destra in orizzontale. A perdita di focus azzerare gli input e mettere in pausa. |
| Audio e dati locali | Avviare l’audio al primo gesto. Salvare record e impostazioni con schema versionato e continuare la partita se lo storage è indisponibile. Menu e impostazioni in HTML per navigazione da tastiera. |

## Roadmap e prove di accettazione

Assunzione di pianificazione. Una persona a tempo pieno, gioco single-player, pubblicazione statica, pack esistenti per il prototipo e art pass mirato. Le stime sono in settimane di lavoro, da aggiornare a fine prototipo.

| Fase | Stima | Esito verificabile |
|---|---:|---|
| 1. Prova tecnica e visiva | 0,5–1 | Una corsia con navicella, colpi e almeno tre piani in movimento. Confronto tra sfocatura e luci attive e profilo leggero. Verificare silhouette e comandi a 480 × 270 e su smartphone in orizzontale. |
| 2. Prototipo giocabile | 1–1,5 | Sessione di circa 90 secondi con tiro continuo, speciale consumabile, pickup di ricarica, tre nemici, collisioni, punteggio, pausa, sconfitta e riavvio. Testare frequenza di tiro, consumo delle cariche e collisioni a passo fisso. |
| 3. Livello dimostrativo | 2–3 | Gola di Rame, 3–4 minuti, boss in due fasi, audio, HUD, record locale e comandi touch. Il boss segnala la raffica e lascia una traiettoria di schivata. Dal menu a vittoria o sconfitta la sessione si chiude e riparte. |
| 4. Tre livelli e pubblicazione | 3–5 | Aggiungere Cantiere di Marea e un terzo settore orbitale con nuove combinazioni. Uniformare palette, animazioni e direzione delle luci. Completare crediti, test cross-browser e build statica. |

**Totale indicativo.** Demo in 3,5–5,5 settimane, prima versione di tre livelli in 6,5–10,5 settimane. Il lavoro sui fondali su misura e sulle animazioni del boss può spostare la stima.

**Obiettivi iniziali.** Misurare un tratto di 60 secondi nella sequenza più affollata. Puntare a 60 fps su desktop e ad almeno 30 fps stabili sul telefono di riferimento con profilo leggero. Budget iniziale di 6 MB trasferiti fino alla prima partita, misurati a cache vuota. Eseguire prove su Chrome, Firefox ed Edge desktop, Safari iOS e Chrome Android. Includere cambi di orientamento, pausa e ritorno alla scheda, audio muto, pressioni simultanee touch, riduzione dei lampi e assenza di perdite di leggibilità quando i colpi attraversano aree luminose.

La prima decisione a valle del prototipo è artistica e misurabile. Se i piani prerenderizzati rendono leggibile il campo e trasmettono la profondità delle bozze, possono diventare la pipeline di produzione. Se la scena richiede luci che reagiscono agli attacchi o scorci che cambiano durante lo scorrimento, provare la geometria in un solo segmento e misurarne il costo prima di estenderla ai tre livelli.
