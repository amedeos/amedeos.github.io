---
layout: post
title:  "Fondo pensione o ETF, a parità di costo: il caso Fon.Te. Dinamico"
date:   2026-12-23 12:00:00 +0100
lang: it
description: "Un milione di futuri simulati per confrontare Fon.Te. Dinamico, con la composizione prevista dal bando del 2025, e un ETF azionario mondiale a parità di costo netto. Con grafici interattivi."
categories: [FIRE]
tags: [fondo-pensione, fonte, etf, monte-carlo, bootstrap, statistics, investing, italy]
---
*In short, for English readers: is it better for an Italian employee to pay into a pension fund or into a world equity ETF, at the same net cost? I simulated one million 30-year futures for Fon.Te. Dinamico, using the asset mix of its 2025 call for managers. After taxes the fund ends ahead of an MSCI World ETF in 64% of them at a gross salary of 30,000 euros, and in 93% at 60,000. The result depends heavily on the years of history used. The edge comes from the employer and from the taxman, not from the markets. The post is in Italian, because its readers are Italian employees; the [code](https://github.com/amedeos/pension-vs-etf) is documented in English.*

**Attenzione:** questa è una **simulazione sul passato** (2001-2026), non una previsione né una consulenza finanziaria. Riguarda una composizione del fondo **possibile, non ancora in vigore**. Personalmente sono iscritto a Fon.Te. con il comparto Dinamico, e questo potrebbe intrinsecamente creare un bias da parte mia.

<link rel="stylesheet" href="/files/pension-vs-etf/charts.css">

* Indice
{:toc}

## La risposta breve

Un dipendente del commercio può versare in Fon.Te., il fondo pensione di categoria, oppure comprare da solo un ETF azionario mondiale. Ho confrontato le due strade **a parità di costo netto**: nel fondo entrano 5.300 € l'anno, nell'ETF la cifra che quel versamento costa davvero al lavoratore. Poi ho contato in quanti futuri simulati vince il fondo.

Tra i comparti di Fon.Te. ho scelto il **Dinamico** perché è quello con la maggiore componente azionaria: oggi il 60%, contro il 40% del Crescita e il 25% dello Sviluppo, mentre il Conservativo, che è garantito, ne ha pochissima ([Documento sulla politica di investimento](https://fondofonte.it/wp-content/uploads/2025/03/FonTe-DPI-Novembre-2026.pdf), pagine 20, 25 e 29 del PDF). È quindi il comparto più vicino a un ETF azionario, anche se una buona parte resta in obbligazioni.

Dopo 30 anni, tasse finali comprese, il fondo è davanti a un ETF MSCI World in questa quota di percorsi:

| RAL | Nel fondo, ogni anno | Nell'ETF, ogni anno | Fondo davanti |
|-----|------:|------:|------:|
| 30.000 € | 5.300 € | 3.723 € | 64,3% |
| 40.000 € | 5.300 € | 3.136 € | 80,4% |
| 60.000 € | 5.300 € | 2.491 € | 93,3% |
| 100.000 € | 5.300 € | 2.138 € | 97,3% |

**Queste percentuali sono un ordine di grandezza, non una previsione.** Dipendono molto dal periodo storico usato: con 30.000 € di RAL, togliendo cinque anni di storia alla volta, si va dal 25% all'88%. Con 60.000 € il fondo resta favorito in ogni prova ([qui i dettagli](#quanto-conta-la-storia)).

La spinta non viene dai mercati: un ETF tutto azionario, in media, rende di più. Viene dal **contributo del datore**, dall'**IRPEF risparmiata** e dalle **tasse più leggere all'uscita**. Senza il datore il vantaggio cala molto, come si vede [più avanti](#senza-il-datore). Se vuoi provare subito i tuoi numeri, vai a [Il tuo caso](#il-tuo-caso).

## La premessa: una composizione possibile, non certa

Il 24 luglio 2025 Fon.Te. ha pubblicato un [bando per scegliere i nuovi gestori](https://fondofonte.it/wp-content/uploads/2025/07/Fondo-Fon.Te_.-_-PUBBLICA-SOLLECITAZIONE-DI-OFFERTE-PER-SELEZIONE-GESTORI_Lug-25.pdf) dei comparti Sviluppo, Crescita e Dinamico. A pagina 12 c'è il benchmark dei nuovi mandati "Bilanciato azionario attivo" del Dinamico. È quello che ho simulato.

| | Benchmark attuale | Benchmark del bando |
|---|---|---|
| Azioni | **60%**: Dow Jones Sustainability World, 35% in euro e 25% in valuta locale | **55%**: MSCI Nord America 22%, Europa 18,5%, Emergenti 8,5%, Pacifico 6% |
| Titoli di Stato | **30%**: Europa 25%, USA 5% | **31%**: euro 13,5%, resto del mondo 10%, legati all'inflazione 5%, emergenti 2,5% |
| Obbligazioni societarie | **10%**: euro | **14%**: USA 7,5%, euro 5%, high yield 1,5% |

**Non è detto che il fondo diventi così.** Ci sono almeno tre motivi di cautela:

- **La data continua a spostarsi.** A luglio 2026 il fondo indicava il **30 novembre 2026** come ultimo giorno dei mandati attuali, quelli che seguono il benchmark di oggi. Il [Documento sulla politica di investimento del 17 novembre 2026](https://fondofonte.it/wp-content/uploads/2025/03/FonTe-DPI-Novembre-2026.pdf) (pagina 38 del PDF) riporta quella data e la rinvia al **31 marzo 2027**. È la quinta proroga: la prima scadenza era il 31 ottobre 2024.
- **Il bando lascia spazio a modifiche.** Definisce "indicative" le caratteristiche dei mandati, "ferma restando la facoltà del Consiglio di Amministrazione di apportare modifiche in sede di stipula delle relative Convenzioni", cioè dei contratti con i gestori ([pagina 3 del bando](https://fondofonte.it/wp-content/uploads/2025/07/Fondo-Fon.Te_.-_-PUBBLICA-SOLLECITAZIONE-DI-OFFERTE-PER-SELEZIONE-GESTORI_Lug-25.pdf#page=3)).
- **Una parte resta fuori.** Il bando prevede anche un mandato "Multicomparto", pensato per gli investimenti nei mercati privati: circa 110 milioni per il Dinamico, contro i circa 540 dei tre mandati che ho simulato.

Al 23 dicembre 2026 non ho trovato notizie sull'esito della selezione. Il documento in vigore è sempre nella pagina [Documenti del Fondo](https://www.fondofonte.it/documenti-del-fondo/).

## Il confronto equo: stesso costo netto

Confrontare 5.300 € nel fondo con 5.300 € nell'ETF sarebbe sbagliato, perché i primi non li paghi tutti tu:

- il **datore di lavoro** versa l'1,55% della retribuzione utile per il TFR, che qui approssimo con la RAL. Lo fa solo se tu versi almeno lo 0,55% e destini al fondo anche il TFR ([Nota informativa](https://www.fondofonte.it/wp-content/uploads/2026/10/PARTE-I-INFORMAZIONI-CHIAVE-PER-ADERENTE-1.pdf), pagina 14 del PDF). Le quote sono quelle del terziario: controlla il tuo contratto;
- quello che versi tu si **deduce dal reddito**, fino a 5.300 € l'anno contributo del datore compreso ([Documento sul regime fiscale](https://www.fondofonte.it/wp-content/uploads/2026/01/DOCUMENTO-SUL-REGIME-FISCALE_luglio-2026-DEF.pdf)), e lo Stato ti restituisce l'IRPEF su quella cifra.

Quello che resta è il tuo **costo netto**, ed è esattamente la somma che la simulazione mette nell'ETF. Muovi il cursore sulla tua RAL:

<div class="pve" data-chart="flussi"><p>Grafico interattivo: serve JavaScript. Con 30.000 € di RAL versi 4.835 €, recuperi 1.112 € di IRPEF e il datore aggiunge 465 €: il tuo costo netto è 3.723 €.</p></div>

I due scalini del grafico sono gli scaglioni IRPEF. Quando l'imponibile supera 28.000 € l'aliquota passa dal 23% al 33%, oltre 50.000 € al 43%: la deduzione vale di più e il costo netto scende.

## Come è fatto il calcolo

### 1. La storia mese per mese

Ho ricostruito il rendimento che la composizione del bando avrebbe avuto in ogni mese da gennaio 2001 a novembre 2026, e lo stesso per MSCI World e MSCI ACWI in euro.

- Le **azioni** usano gli indici MSCI, dividendi compresi.
- I **titoli di Stato** sono ricavati dai tassi pubblicati da BCE, Bundesbank, Banca d'Italia e Federal Reserve: il programma "compra" titoli a 2, 5, 10 e 20 anni e ne ricalcola il prezzo a ogni variazione dei tassi.
- **Obbligazioni societarie, emergenti e legate all'inflazione** (il 21,5% del totale) sono stimate, perché non ho i loro indici. È il punto più debole del modello.

### 2. Costi e tasse

| Quando | Fon.Te. Dinamico | ETF |
|---|---|---|
| Ogni mese | entra 1/12 di 5.300 €, meno 22 € l'anno di quota associativa (2025) | entra 1/12 del tuo costo netto |
| Costo annuo | 0,17% (2025) | 0,15% |
| Fine anno | 20% sui rendimenti, 12,5% per la parte dei titoli di Stato | bollo dello 0,2% sul valore |
| All'uscita | dal 15% al 9% sui **contributi** dedotti, mai sui rendimenti | 26% sul **guadagno** |

L'aliquota di uscita del fondo resta al 15% per i primi 15 anni, poi scende di 0,3 punti l'anno: dopo 30 anni è il 10,5%.

### 3. Il bootstrap: futuri fatti di pezzi di passato

Abbiamo un solo passato, e un solo passato non basta per parlare di probabilità. Il **bootstrap** è un modo per ricavarne tanti futuri plausibili: si pescano a caso pezzi di storia vera e si mettono in fila, finché non coprono 30 anni.

Due dettagli contano:

- **Si pescano blocchi di 12 mesi consecutivi**, non mesi singoli. Le crisi durano, e mescolare i mesi uno a uno le spezzerebbe. Dodici è una via di mezzo: il distacco tra ETF e fondo tende a durare, e i blocchi più corti lo spezzano a favore del fondo. Con 30.000 € di RAL il fondo è davanti nel 66,6% dei percorsi con blocchi di 6 mesi, nel 64,3% con 12 e nel 61,6% con 24. Non servono 30 blocchi separati di storia: un blocco può partire da uno qualsiasi dei 311 mesi, e i blocchi possono sovrapporsi. Il limite vero è un altro: [25 anni di storia sono pochi](#quanto-conta-la-storia), qualunque sia la lunghezza dei blocchi.
- **Ogni mese porta con sé tutto**: fondo, ETF e inflazione restano quelli dello stesso mese. Se crollano le azioni, crollano in entrambi i piani.

<div class="pve" data-chart="percorso"><p>Grafico interattivo: serve JavaScript. Mostra quali mesi del 2001-2026 compongono un percorso simulato di 30 anni.</p></div>

### 4. Il Monte Carlo: ripetere e contare

Un percorso solo è un aneddoto. Il metodo **Monte Carlo** consiste nel ripetere il sorteggio moltissime volte, far crescere i due piani in ogni percorso, con costi e tasse, e contare in quanti vince il fondo. Qui i percorsi sono **un milione**.

Con pochi percorsi la percentuale balla, con tanti si ferma:

<div class="pve" data-chart="montecarlo"><p>Grafico interattivo: serve JavaScript. Con 100 percorsi il margine di sorteggio è di circa 10 punti, con 10.000 di circa 1 punto, con un milione di circa 0,1.</p></div>

Attenzione a cosa significa. Un milione di percorsi toglie il rumore del sorteggio, **non gli errori delle ipotesi**. Se i prossimi 30 anni non somiglieranno al 2001-2026, la percentuale sarà precisa ma sbagliata.

## I risultati

### Per RAL e per durata

<div class="pve" data-chart="matrice"><img src="/images/pension-vs-etf/01_decision_matrix.png" alt="Quota di percorsi con il fondo davanti, per RAL e anni di versamenti, contro MSCI World e MSCI ACWI (etichette in inglese)"></div>

Tre cose da notare:

1. **All'inizio il fondo vince quasi sempre.** Parte con più soldi versati, e il mercato non ha ancora avuto il tempo di recuperare.
2. **Più passano gli anni, più l'ETF recupera**, perché è tutto azionario e il fondo solo al 55%.
3. **Le tasse finali contano.** Passa a "prima": con 30.000 € di RAL e 30 anni il fondo scende al 47,9%, testa o croce. A decidere, lì, è il 26% che l'ETF paga sui guadagni.

### Quanto si accumula

<div class="pve" data-chart="fascia"><img src="/images/pension-vs-etf/08_values_over_time.png" alt="Valore dei due piani anno per anno in euro di oggi, per RAL: mediana e fascia 10-90% (etichette in inglese)"></div>

La fascia dell'ETF è molto più larga. Con 30.000 € di RAL, dopo 30 anni e in euro di oggi:

| | Caso sfortunato (10°) | Mediana | Caso fortunato (90°) |
|---|---:|---:|---:|
| Fon.Te. Dinamico | 110.339 € | 166.897 € | 245.053 € |
| ETF MSCI World | 72.361 € | 146.816 € | 311.249 € |

Il fondo protegge di più quando va male, l'ETF premia di più quando va bene. Per questo la probabilità di essere davanti non dice tutto: conta anche quanto sei disposto a rischiare.

### Da dove vengono i soldi

<div class="pve" data-chart="soldi"><img src="/images/pension-vs-etf/06_who_pays.png" alt="Scomposizione del valore medio dopo 30 anni: costo netto, IRPEF risparmiata, datore, guadagni, tasse (etichette in inglese)"></div>

Con 30.000 € di RAL i valori medi sono quasi uguali: 326.476 € il fondo, 329.849 € l'ETF, in euro nominali. Eppure il fondo è davanti nel 64,3% dei percorsi. Pochi futuri azionari molto fortunati alzano la media dell'ETF, ma non il suo risultato tipico.

## Il tuo caso {#il-tuo-caso}

Il fondo riceve sempre 5.300 €, e il valore dell'ETF è proporzionale a quanto ci versi. Quindi dalla stessa simulazione si ricava il risultato per **qualsiasi RAL e qualsiasi contributo del datore**, non solo per quelli in tabella:

<div class="pve" data-chart="caso"><p>Grafico interattivo: serve JavaScript. Nel frattempo puoi usare la tabella "Per RAL e per durata".</p></div>

Nota la soglia di parità: dopo 30 anni, contro MSCI World, è di circa **4.210 € l'anno nell'ETF, qualunque sia la tua RAL**. Se il tuo costo netto sta sotto, il fondo è favorito, e più sta sotto più lo è.

### L'euro in più: senza il datore {#senza-il-datore}

Prova a portare il contributo del datore a 0%. Dopo 30 anni, con 30.000 € di RAL, la quota di percorsi con il fondo davanti scende **dal 64,3% al 53,8%**. Con 60.000 € scende dal 93,3% all'81,2%. Su periodi più brevi il fondo resta più avanti: con 30.000 € di RAL e senza datore è al 75,7% dopo 10 anni e al 62,8% dopo 20.

Non è un caso teorico. Il contributo del datore si ottiene già versando il minimo, lo 0,55%: ogni euro oltre quella soglia gode della deduzione, ma non porta altri soldi del datore. Conviene quindi separare due decisioni:

- **Il minimo per avere il datore.** Con 30.000 € di RAL versi 165 € l'anno, 127 € al netto dell'IRPEF, e nel fondo ne entrano 630. È la parte più conveniente, ma porta con sé anche il TFR, che questo confronto non conta.
- **Tutto il resto.** Qui decidono la tua aliquota IRPEF, quanto rischio vuoi e quando ti serviranno i soldi. Su 30 anni, con un'aliquota del 23% è quasi testa o croce, con il 43% il fondo resta favorito.

## Quanto contano le ipotesi

Ho rifatto la simulazione cambiando un'ipotesi alla volta:

<div class="pve" data-chart="varianti"><img src="/images/pension-vs-etf/12_sensitivity.png" alt="Quota di percorsi con il fondo davanti dopo 30 anni nelle cinque varianti, per tre RAL (etichette in inglese)"></div>

Con 30.000 € di RAL si va dal 61,5% al 66,6%: il quadro non cambia. Nessuna di queste varianti, però, mette alla prova l'ipotesi più forte, cioè che i mercati renderanno come nel 2001-2026.

### Quanto conta la storia {#quanto-conta-la-storia}

Ho rifatto la simulazione togliendo dalla storia cinque anni alla volta. Ecco in quanti percorsi il fondo è davanti a un ETF MSCI World dopo 30 anni, tasse finali comprese:

| Storia usata | RAL 30.000 € | RAL 40.000 € | RAL 60.000 € |
|-----|------:|------:|------:|
| **Tutta, 2001-2026** | **64,3%** | **80,4%** | **93,3%** |
| Senza 2001-2005 | 24,9% | 44,9% | 72,0% |
| Senza 2006-2010 | 38,2% | 58,3% | 81,5% |
| Senza 2011-2015 | 78,3% | 89,6% | 97,0% |
| Senza 2016-2020 | 70,3% | 84,1% | 94,6% |
| Senza 2021-2025 | 87,6% | 95,1% | 99,0% |

Nel 2001-2005 e nel 2006-2010 le azioni mondiali, in euro, hanno perso valore. Senza uno di quei periodi l'ETF migliora, e con 30.000 € di RAL diventa lui il favorito. Senza il 2021-2025, molto buono per le azioni, succede il contrario. Con 60.000 € il fondo resta sempre favorito, perché IRPEF risparmiata e datore gli danno un vantaggio di partenza più grande.

Venticinque anni sono pochi per parlare di 30 anni di futuro. Il 64,3% quindi non è la probabilità che il fondo vinca: è la quota di percorsi in cui vince se i mercati di domani sono fatti con i pezzi di questo passato. Per provare mercati diversi, scegli tu i rendimenti:

<div class="pve" data-chart="laboratorio"><p>Grafico interattivo: serve JavaScript. Calcola i due piani con rendimenti annui costanti scelti da te.</p></div>

## Cosa il modello non dice

- **La liquidità.** Un ETF si vende quando vuoi. Il fondo è vincolato fino alla pensione, salvo anticipazioni e riscatti. Nessuna percentuale qui sopra dà un prezzo a questa differenza.
- **Il TFR** è escluso da entrambi i lati, ma non è una scelta separata: per avere il contributo del datore devi destinare al fondo anche quello. Da lì in poi rende quanto il fondo, invece della rivalutazione di legge del TFR lasciato in azienda. Può andare meglio o peggio, e qui non è calcolato. Chi è assunto dal 1° luglio 2026 e non sceglie entro 60 giorni viene iscritto in automatico, con tutto il TFR ([guida di Fon.Te.](https://www.fondofonte.it/adesione/guida-adesione-automatica/)).
- **Come si incassa.** Il calcolo suppone di chiudere tutto in un giorno. I limiti alla quota in capitale, la rendita e le anticipazioni non sono modellati.
- **La tua carriera.** RAL e versamento restano fermi per 30 anni, anche in termini nominali.
- **Le stime sul 21,5% del fondo**, troppo ottimistiche in una crisi come il 2008.
- **La bravura del gestore.** Il fondo segue il benchmark, senza fare né meglio né peggio.
- **I costi futuri.** Ho usato lo 0,17% di gestione del 2025. La Nota informativa di novembre 2026 indica lo 0,19% circa, e i nuovi mandati potrebbero cambiarlo ancora. La variante allo 0,27% copre già questa differenza.
- **Le addizionali e le detrazioni IRPEF**, che cambiano un po' il costo netto di ciascuno.

## In sintesi

1. **Sul versamento minimo il vantaggio più forte è il contributo del datore**: con 30.000 € di RAL, 127 € netti ne portano 465. Si ottiene versando almeno lo 0,55% e destinando al fondo anche il TFR. Sui 5.300 € interi pesa di più l'IRPEF risparmiata, fino a circa 103.000 € di RAL.
2. **Oltre il minimo dipende dall'aliquota.** Più è alta, più la deduzione favorisce il fondo.
3. **L'ETF ha più potenziale e più rischio**, e in più è liquido.
4. **La nuova composizione non è ancora in vigore.** Se i mandati definitivi saranno diversi, il calcolo andrà rifatto.

## Trasparenza e fonti

Sono iscritto a Fon.Te. Questo è un lavoro personale e nessuno lo ha finanziato. Non è una consulenza finanziaria: per decidere, valuta la tua situazione o rivolgiti a un consulente.

- **Codice:** [pension-vs-etf su GitHub](https://github.com/amedeos/pension-vs-etf), con metodo, parametri e test.
- **Risultati dei grafici:** [data.json](/files/pension-vs-etf/data.json). Contiene solo risultati aggregati delle simulazioni. I dati di partenza non sono pubblicati, perché le licenze di alcune fonti non lo permettono.
- **Dati alla base del calcolo:** MSCI, BCE, Deutsche Bundesbank, Banca d'Italia, Federal Reserve Board, Eurostat, con elaborazioni mie. Nessuna di queste istituzioni ha rivisto o approvato il lavoro.
- **Documenti di Fon.Te.:** quelli collegati nel testo, consultati il 23 dicembre 2026.
- **Sullo stesso metodo:** [The 4% rule in Europe: a Monte Carlo analysis for FIRE investors](/fire/2026/04/08/The-4-percent-rule-in-Europe-a-Monte-Carlo-analysis.html).

<script src="/files/pension-vs-etf/model.js" defer></script>
<script src="/files/pension-vs-etf/charts.js" defer></script>
