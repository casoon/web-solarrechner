# Solarrechner: Photovoltaik und Speicher, Stunde für Stunde durchgerechnet

Wirtschaftlichkeitsrechner für Photovoltaik in Deutschland, gebaut als Demonstration von [Chartlet](https://github.com/casoon/chartlet), [Open Grid](https://github.com/casoon/opengrid) und [Lightweight PDF](https://github.com/casoon/lightweight-pdf) mit Astro und Svelte. Der Rechner vergleicht Balkonkraftwerk, reguläre Photovoltaik und dieselbe Anlage mit Speicher. Die Ergebnisse dienen einem überschlägigen Varianten- und Amortisationsvergleich. Der Rechner ist kostenlos und anbieterneutral: keine Anmeldung, keine Paywall, keine Vermittlung von Angeboten. Er rechnet mit sichtbaren, veränderbaren Annahmen und legt den Rechenweg offen.

Live: [solarrechner.casoon.de](https://solarrechner.casoon.de). [So rechnet der Solarrechner](https://solarrechner.casoon.de/de/rechenweg/) geht den Rechenweg an einem Beispiel durch, die [Projektseite](https://solarrechner.casoon.de/de/about/) nennt Quellen und Grenzen.

<img src="docs/screens/energiefluss.webp" width="1479" height="1258" alt="Energiefluss als Sankey-Diagramm im Solarrechner: Solarpotenzial und Netzbezug links, Direktverbrauch, Speicher und Überschuss in der Mitte, Bedarf, Einspeisung und Verluste rechts, darunter Direkt-, Speicher- und Netzstrom in Kilowattstunden">

<img src="docs/screens/ergebnis.webp" width="1419" height="932" alt="Ergebnisfeld des Solarrechners für das Beispiel Berlin mit 5-kWh-Speicher: Vorteil im ersten Betriebsjahr, Investition, Amortisation ab Jahr 15, Eigenversorgung 75 Prozent, Kapitalwert und interner Zinsfuß">

<img src="docs/screens/deckung-heatmap.webp" width="1479" height="851" alt="Heatmap im Solarrechner: Anteil des Bedarfs, den Solarstrom und Speicher decken, nach Monat und Tageszeit in Prozent">

*Aufnahmen der Live-App mit der Vorlage „PV-Überschussladen“ für Berlin (10115).*

## Funktionsumfang

- Zwölf anpassbare Vorlagen: kleiner Steckersolar-Einstieg, angewinkelte Balkonmodule, Steckersolar im Homeoffice, Reihenhaus ohne Akku, tagsüber anwesendes Paar, Bungalow mit Flachdach, vierköpfige Familie, Pendlerauto am Abend, PV-Überschussladen, Familienhaus mit Auto/Wärmepumpe, großes Haus mit zwei Autos/Wärmepumpe und Altbau mit Elektro-Nachrüstung/Kredit. Die Auswahl setzt das Verbrauchs-/Anlagen-/Kostenprofil und die Neigung der Montageart; Standort, Himmelsrichtung, Inbetriebnahme, eigener Strompreis und Lastspitzen-Annahme bleiben erhalten.
- Kostenstufen „Günstig“, „Orientierung“ und „Aufwendig“; automatische Anpassung an Anlagen-/Speichergröße oder bewusste Neuschätzung per Knopfdruck. Eigene Basis-/Speicherpreise deaktivieren die Größenautomatik und werden bei weiteren Größenänderungen erhalten. Zusatzarbeiten mit eigenen Eurobudgets: Montageservice, Gerüst, Schrankanpassung oder neuer Schrank, Überspannungsschutz, SLS, zusätzlicher Stromkreis und Erdung. Ein neuer Komplettschrank bündelt SLS/Überspannungsschutz. Montage-Eigenleistung entfernt nur den gewählten Arbeitslohn, nicht Material oder Elektroprüfung.

- PLZ-/Ortssuche aus lokal ausgelieferten GeoNames-Daten; manuelle Koordinaten, Neigung mit Montage-Voreinstellungen (Balkon: Geländer 90°, angewinkelt 60°, aufgeständert 35°; Dach: Flachdach 15°, Schrägdach 35°), Ausrichtung und Schattenannahme.
- Standortabhängige PVGIS-Erträge: stündliches Wetterjahr 2023, auf langjährige Monatsmittel (SARAH3 2005–2023) normiert. Berlin als sofort verfügbare öffentliche Referenz für 15°, 35°, 60° und 90° Neigung (Süd); andere Orte und Winkel nach bestätigtem Abruf.
- Synthetische Haushaltsprofile mit drei Lastspitzen-Annahmen (gleichmäßig als Obergrenze, typisch, vorsichtig): Ein Teil des Haushaltsverbrauchs fällt als kurze Spitzen an, die PV und Speicher nur bis zu ihrer Leistung decken. Null/ein/zwei Elektroautos mit Abendladen oder PV-Überschussladen (ab der kleinsten Ladeleistung der gewählten Wallbox-Art, an wählbar vielen Tagen pro Woche, Rest ab 17 Uhr bis auf einen wählbaren Puffer im Autoakku; der Aufpreis für eine Wallbox mit Solarsteuerung zählt dann zur Investition). Der Speicher versorgt standardmäßig nur das Haus; die Autoladung wird nach Sonne, Speicher und Netz ausgewiesen und optionale Wärmepumpe. Ein gemeinsamer Zähler; beide Autos verwenden dasselbe Fahr-/Ladeprofil.
- Optionale zweite Dachfläche mit eigener Neigung und Ausrichtung (zum Beispiel Ost-West): beide PVGIS-Profile werden je Stunde nach Modulleistung gewichtet, Kosten und Regeln gelten für die Summe an einem Wechselrichter.
- Vergleiche derselben Rechnung: andere Anlagengrößen mit Kosten und Regeln je Größe, und bei E-Autos Abendladen, Tagesladen nur am Wochenende und „immer ein Auto zu Hause“ jeweils ohne und mit Speicher, samt Stromkosten im ersten Jahr (mit Grundpreis). Ein Gedankenspiel stellt ein geleastes Zweitauto, das immer zu Hause lädt, dem gewählten Speicher gegenüber. Beides auch im PDF, dort mit einer Seite „Begriffe“.
- Stündliche Energie- und Speicherbilanz mit Verlusten, Standby, AC-Leistungsgrenzen und Abregelung. Vereinfachte AC-Kopplung; kein exaktes DC-BKW-Speichermodell.
- Vollständige Kostenblöcke, laufende Kosten, Ersatzgeräte, Alterung, Speicherersatz nach Jahr oder Vollzyklen, Wechselrichterkappung getrennt von der Exportabregelung, Speichermehrnutzen mit Vergleich typischer Speichergrößen, Projekt-Cashflows, Kapitalwert, interner Zinsfuß und Annuitätendarlehen mit Gebühren/Restschuld.
- Einstellungen als JSON speichern, laden und als Link teilen (`src/lib/solar/settings.ts`). Das Format trägt eine Version; fehlende Felder nehmen die aktuellen Standardwerte, unbekannte werden ignoriert, Dateien einer neueren Version abgelehnt. Der Link legt die komprimierten Einstellungen in den Adressanker `#einstellungen=…`, der nie an einen Server geht. Ergebnisse sind nicht Teil der Einstellungen: Beim Laden rechnet der Rechner neu.
- Seite „Anbieter-Modelle“ (`/de/anbieter/`, `src/lib/solar/offers.ts`): Kauf beim Fachbetrieb oder Komplettanbieter, Miete, Dachpacht und Contracting, je mit Festpreis oder dynamischem Tarif, über einen eigenen Haushalt und eine eigene Paketgröße. Dieselbe stündliche Bilanz auf dem Berliner Profil, unabhängig von der Anlage im Rechner. Lastverschiebung im dynamischen Tarif als sichtbare Annahme (verschiebbarer Anteil je Verbraucher, Ersparnis je kWh), keine Börsenpreisreihe. Die Miete wird zusätzlich als Kreditzins gegenüber dem Kauf desselben Pakets ausgewiesen; Einordnung und Quellen stehen auf der Seite.
- Chartlet-Diagramme: Energiefluss (Sankey), Stromrechnung (Wasserfall), typischer Tag, Stromherkunft pro Monat, Deckungs-Heatmap nach Monat und Uhrzeit, Amortisation und Strompreis-Szenarien. Open-Grid-Monats-/Jahrestabellen sowie lokale PDF-Berichte mit Lightweight PDF 0.3.1. PDF-Berichte halten Ergebnisvergleich, Kosten, Strompreis- und Vergütungs-Szenarien samt Break-even, Autoladung, Energie-/Finanztabellen, Annahmen und Quellen fest. HTML-Tabellen bleiben bei fehlendem WASM verfügbar.

Das Regelszenario wird nach Inbetriebnahmedatum gewählt (Prüfstand 27.12.2026). Bis 31.12.2026 gelten die veröffentlichten Sätze für 01.08.–31.12.2026, ab 01.01.2027 das EEG 2027 ([BGBl. 2026 I Nr. 426](https://www.recht.bund.de/eli/bund/bgbl-1/2026/426)). Dachanlagen unter 20 kW erhalten eine feste Einspeisevergütung, bei Inbetriebnahme bis Juli 2027 7 ct/kWh; für spätere Inbetriebnahmen sinken die anzulegenden Werte halbjährlich um 1 %, ab 2029 und 2030 zusätzlich stufenweise. Ab 20 kW zahlt der Netzbetreiber den Jahresmarktwert (höchstens 10 ct/kWh) abzüglich Vermarktungskosten. Wahlweise rechnet das Modell Direktvermarktung mit Marktprämie aus einem angenommenen Jahresmarktwert. Die Fördersätze stehen unter dem Vorbehalt der EU-Beihilfegenehmigung (§ 104), das Modell setzt sie voraus. Marktwerte, Preise und Vermarktungsentgelte bleiben veränderbare Annahmen. Zum Vergleich gibt es das fortgeschriebene bisherige EEG, ein Nullerlös-Szenario und einen eigenen Satz.

Im EEG 2027 gilt ein Exportlimit von 50 %: unter 20 kW bis zur als betriebsbereit angenommenen Mess-/Steuertechnik, ab 20 kW dauerhaft. Bis 2 kW fällt keine Technikpflicht an, das Limit bleibt dort bestehen. Im bisherigen EEG sind es 60 %, über 7 kW nur bis zur Technik, dann 100 %. Die stündliche Energiebilanz wird mit dem jeweiligen Limit neu gerechnet. Zusätzliche Einbaukosten werden einmal und laufende Mess-/Steuerkosten ab dem gewählten Betriebsjahr angesetzt; bereits enthaltene Leistungen sind auf 0 zu setzen. Einbau im ersten Jahr ist Teil von Investition und Finanzierung, späterer Einbau Teil des entsprechenden Zahlungsstroms. Direktvermarktung setzt im Modell betriebsbereite Technik voraus; bis dahin zahlt der Netzbetreiber.

Erlösphasen werden kalendarisch über monatliche Ertragsanteile gerechnet, innerhalb des Monats gleichverteilt. Der frei gewählte unbezahlte Exportanteil ist eine Sensitivität, keine gesetzlich feststehende 10-%-Regel. Bei Zahlung durch den Netzbetreiber greift er ab dem Kalenderjahr nach dem angenommenen Technik-Einbau, im Direktmarkt ab Start. Keine Viertelstunden-Preisabrechnung, keine automatische Förderverlängerung nach § 51a, kein MiSpeL-Netzladen, keine Speicherarbitrage oder bidirektionales Laden. Strompreis-Szenarien verändern nur den Wert des Eigenverbrauchs; Erlösphasen und Nebenkosten bleiben identisch. PDF/JSON enthalten das gewählte Regelprofil und seine Annahmen. Keine Ertrags- oder Amortisationszusage.


## Aufbau

Ein pnpm-Workspace mit einer App, `apps/web` (Astro 7, Svelte 5, Cloudflare Worker).

```
apps/web/
  src/lib/solar/      Rechenmodell, reines TypeScript ohne Browser- oder Server-Abhängigkeit
    model.ts          Lastprofile, stündliche Energiebilanz, Zahlungsströme, Prüfung der Eingaben
    policy.ts         Vergütungsregeln nach Inbetriebnahmedatum (bisheriges EEG, EEG 2027, eigene Annahme)
    presets.ts        Vorlagen, Kostenschätzung, Zusatzarbeiten, Speichergrößen für den Vergleich
    offers.ts         Anbieter-Modelle (Kauf, Miete, Dachpacht, Contracting)
    quality.ts        Vergleich von Modul-, Wechselrichter- und Speicherqualität
    energy-display.ts, result-display.ts
                      Diagramm-Spezifikationen und Tabellenzeilen aus einem Ergebnis
    report.ts         PDF-Bericht
    settings.ts       Einstellungsformat für JSON-Datei und Teilen-Link
    calc-jobs.ts, calc-client.ts, calc.worker.ts
                      Rechenaufträge im Web Worker, damit Vergleiche die Oberfläche nicht blockieren
  src/lib/energy/     Daten und Rechnung der Hintergrundseiten (Stromversorgung, Strompreis, Stromsystem 2045)
  src/components/     Svelte-Rechner (Eingaben, Ergebnis, Diagramme) und Astro-Seiten
  src/pages/          Rechner, Rechenweg, Anbieter-Modelle, Qualität, Hintergrundseiten, Projektseite (de/en),
                      API-Endpunkt für PVGIS
  config/astro.ts     Astro-Grundeinstellungen (CSP, Post-Audit)
  scripts/            Asset-Sync für Chartlet/Open Grid/PDF, Datenabgleich für Energie und Preise,
                      Vorschaubild aus einer echten Rechnung
  public/data/        GeoNames-Orte, mitgelieferte Berliner PVGIS-Profile
e2e/                  Browsertests gegen den gebauten Worker
```

Ablauf einer Rechnung:

1. **Profil:** Ein PVGIS-Stundenprofil (Ertrag je kWp und Temperatur, 8.760 Stunden) für Ort, Neigung und Ausrichtung. Berlin liegt bei, alles andere holt `/api/solar` nach Bestätigung von PVGIS. Eine zweite Dachfläche wird stundenweise nach Modulleistung gewichtet (`combineSurfaces`).
2. **Bedarf:** `demands` verteilt Haushalt, Wärmepumpe und Autoladen synthetisch auf jede Stunde, mit Wochenend- und Jahreszeitverlauf.
3. **Energiebilanz:** `simulate` gleicht jede Stunde ab: Direktverbrauch (mit kurzen Lastspitzen), Speicher laden und entladen, Einspeisung bis zum Exportlimit, Abregelung, Netzbezug. Ein Vorlauf über dasselbe Jahr verhindert geschenkte Anfangsladung.
4. **Zahlungsströme:** `calculate` rechnet dieselbe Anlage ohne und mit Speicher über den Betrachtungszeitraum, mit Alterung, Preisänderung, Vergütungsphasen, Ersatzgeräten (Speicher nach Jahr oder Vollzyklen), Kredit, Kapitalwert und internem Zinsfuß.
5. **Darstellung:** Die Ergebnisse werden zu Chartlet-Spezifikationen und Open-Grid-Zeilen; Diagramme, Tabellen und PDF entstehen im Browser per WebAssembly.

Das Modell läuft vollständig im Browser und wird bei jeder Eingabe neu gerechnet. `pnpm test:solar` prüft Energieerhaltung, Ladeprofile, Finanzierung, Vergütungsgrenzen, das Einstellungsformat und den PDF-Bericht.

## Lokal arbeiten

```sh
pnpm install --frozen-lockfile
pnpm dev                 # http://localhost:5156
pnpm verify              # Biome, Typen, Unit- und Modelltests, Build
pnpm test:e2e            # Browsertests gegen den gebauten Worker (vorher pnpm build)
```

`pnpm deploy:solar` baut und veröffentlicht den Worker; dafür ist ein Cloudflare-Zugang nötig, das Konto kommt aus `CLOUDFLARE_ACCOUNT_ID` in `apps/web/.env`. Ohne `.env` rechnet der Build mit der Produktions-URL, siehe `.env.example`.

## Daten und Datenschutz

[JRC / PVGIS](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis_en) der Europäischen Kommission liefert Erzeugungs- und Temperaturdaten; Herkunft und Abrufdatum erscheinen im Rechner und in den Exporten. Der eigene Endpunkt erlaubt nur festgelegte PVGIS-Abfragen und hält einen begrenzten öffentlichen Profilcache.

[GeoNames Postal Codes](https://download.geonames.org/export/zip/readme.txt) unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); deutscher Snapshot vom 28.10.2026, dedupliziert und konvertiert. Attribution und Snapshotangaben stehen in `apps/web/public/data/geonames.txt`.

Haushalt, Kosten und Finanzierung werden nur im Browser berechnet und nicht übertragen; kein Konto, keine Analyse-Telemetrie im Anwendungscode. Ort, Neigung und Ausrichtung gehen nur bei einem bestätigten Ertragsabruf an den Server und an PVGIS. Die Cloudflare-Zone kann ein Skript zur Bot-Erkennung einfügen; es gehört nicht zum Anwendungscode.

## Preisorientierung

Die größenabhängige Modellkurve nutzt als Hintergrund die [Angebotsauswertung der Verbraucherzentrale NRW, Stand 28.08.2026](https://www.verbraucherzentrale.nrw/wissen/energie/erneuerbare-energien/was-kostet-eine-photovoltaikanlage-49155). Sie ist kein Live-Marktindex. Glättung, Aufteilung der Grundkosten, −20/+30-%-Preisniveaus und Einzelbudgets sind eigene Schätzannahmen, keine aus der Quelle belegten Quantile oder vollständigen Handwerkerangebote. [Volt Energie](https://volt-e.de/kosten-zaehlerschrank) liefert einen ergänzenden Anbieter-Vergleich für den Schrankumbau. Alle Kosten bleiben veränderbar; Angebote und vorhandene Ausstattung entscheiden über den tatsächlichen Bedarf. JSON-Exporte enthalten Ausgangsvorlage, Preisniveau, Basiskosten und gewählte Zusatzarbeiten zusätzlich zu den wirksamen Gesamtkosten.

## Lizenz

Code unter der [MIT-Lizenz](LICENSE). Die Daten behalten ihre eigenen Bedingungen: GeoNames unter CC BY 4.0, PVGIS-Daten nach den Nutzungsbedingungen der Europäischen Kommission (Quellenangabe erforderlich). Die Schrift Inter (über `@fontsource/inter`) und die im PDF eingebettete Source Sans 3 stehen unter der SIL Open Font License; der Lizenztext für Source Sans 3 liegt in `apps/web/public/licenses/`.
