# Online-Terminbuchung für den Friseursalon Schnittpunkt

Kundinnen und Kunden buchen und stornieren ihre Termine online. Das Salon-Team sieht im geschützten Bereich den Tag auf einen Blick, hakt Termine ab und pflegt Leistungen und Preise.

- Backend: Node.js mit Express (REST-API)
- Datenbank: MySQL
- Frontend: HTML, CSS und JavaScript ohne Framework

Weitere Dokumente: [Anforderungsliste](docs/anforderungen.md), [ER-Diagramm](docs/er-diagramm.md)

## Installation und Start

### Mit Docker (empfohlen)

Voraussetzung: Docker mit Docker Compose

1. Projekt herunterladen

   ```bash
   git clone https://github.com/Tigist24/terminkalender-schnittpunkt.git
   cd terminkalender-schnittpunkt
   ```

2. Vorlage kopieren und in der `.env` ein eigenes `DB_PASSWORD` und `SALON_PASSWORT` eintragen. Ohne eingetragene Passwörter startet der Server nicht.

   ```bash
   cp .env.example .env
   ```

3. Datenbank und Anwendung starten

   ```bash
   docker compose up --build -d
   ```

4. http://localhost:3000 öffnen. Beispieldaten sind schon enthalten.

Beenden: `docker compose down`

### Ohne Docker

Voraussetzungen: Node.js ab Version 20 und MySQL 8.

1. Repository klonen und Pakete installieren

   ```bash
   git clone https://github.com/Tigist24/terminkalender-schnittpunkt.git
   cd terminkalender-schnittpunkt
   npm install
   ```

2. Datenbank mit Tabellen und Beispieldaten anlegen. **Achtung:** Das Skript löscht eine vorhandene Datenbank `schnittpunkt`.

   ```bash
   mysql -u root -p
   ```

   ```sql
   SOURCE sql/schema.sql;
   exit
   ```

   Alternativ die Datei `sql/schema.sql` in MySQL Workbench öffnen und ausführen.

3. `.env.example` nach `.env` kopieren und `DB_USER`, `DB_PASSWORD` und `SALON_PASSWORT` eintragen. Ohne `SALON_PASSWORT` startet der Server nicht.

4. Server starten

   ```bash
   npm start
   ```

| Seite | Adresse |
|---|---|
| Termin buchen | http://localhost:3000 |
| Termin stornieren | http://localhost:3000/storno.html |
| Salon-Bereich | http://localhost:3000/salon.html |

`npm run dev` startet den Server bei Änderungen neu, `npm test` prüft die Buchungsregeln (ohne Datenbank).

Die Beispieltermine liegen relativ zu dem Tag, an dem `schema.sql` ausgeführt wird. Am nächsten Dienstag sind die meisten Termine eingetragen.

## Aufbau

```
index.js            Server, Routen einbinden, Fehlerbehandlung
src/router          welche URL führt zu welcher Funktion
src/controller      Eingaben prüfen, Statuscodes
src/service         Regeln aus dem Protokoll
src/repositories    SQL-Abfragen, alle mit Platzhaltern
src/util            Datenbank-Pool, Zeit, Anmeldung, Mail
public              Frontend
sql                 Schema mit Beispieldaten, Beispielabfragen
test                Tests der Buchungsregeln
```

## API

| Methode | Route | Zweck | Statuscodes |
|---|---|---|---|
| GET | `/api/leistungen` | buchbare Leistungen | 200 |
| GET | `/api/leistungen/:id/mitarbeiter` | wer die Leistung anbietet | 200, 400, 404 |
| GET | `/api/zeiten?leistung_id=&datum=&mitarbeiter_id=` | freie Uhrzeiten, ohne `mitarbeiter_id` oder mit `egal` für alle | 200, 400 |
| POST | `/api/termine` | Termin buchen | 201, 400, 409 |
| GET | `/api/termine/:code` | Termin zum Stornocode | 200, 404 |
| PUT | `/api/termine/:code/storno` | mit Code stornieren | 200, 403, 404, 409 |
| POST | `/api/salon/login` | anmelden | 200, 401, 429 |
| POST | `/api/salon/logout` | abmelden | 200 |
| GET | `/api/salon/termine?datum=` | Tagesübersicht | 200, 400, 401 |
| PUT | `/api/salon/termine/:id/status` | `erledigt` oder `storniert` setzen | 200, 400, 401, 404, 409 |
| GET | `/api/salon/mitarbeiter` | Team | 200, 401 |
| GET | `/api/salon/leistungen` | alle Leistungen, auch inaktive | 200, 401 |
| POST | `/api/salon/leistungen` | Leistung anlegen | 201, 400, 401, 409 |
| PUT | `/api/salon/leistungen/:id` | Leistung ändern | 200, 400, 401, 404, 409 |

Datum immer als `JJJJ-MM-TT`, Uhrzeit als `HH:MM`. Fehler kommen als `{ "error": "..." }`.

## Annahmen und Entscheidungen

Das Protokoll lässt einige Punkte offen. So sind sie umgesetzt:

| Frage | Entscheidung | Grund |
|---|---|---|
| Woran wird ein wiederkehrender Kunde erkannt? | An der E-Mail-Adresse, sie ist eindeutig. Name und Telefonnummer werden bei jeder Buchung aktualisiert. | Telefonnummern werden unterschiedlich geschrieben und in Familien geteilt. |
| Wie muss man nicht alles neu tippen? | Auf Wunsch merkt sich der Browser die Kontaktdaten. Der Server füllt nichts aus. | Sonst könnte jeder mit einer fremden E-Mail-Adresse Namen und Telefonnummer abfragen. |
| Was gilt für gebuchte Termine nach einer Preisänderung? | Der Preis zum Zeitpunkt der Buchung. Er steht im Termin, das ist bewusst doppelt gespeichert. | Kunden zahlen, was ihnen bei der Buchung angezeigt wurde. |
| Darf eine Leistung gelöscht werden? | Nein, sie wird nur deaktiviert. | Alte Termine verweisen weiter auf die Leistung. |
| Wer bekommt den Termin bei „egal“? | Die freie Person mit den wenigsten Terminen an diesem Tag, bei Gleichstand die mit der kleinsten ID. | Die Arbeit verteilt sich gleichmäßig. |
| Pausen, Feiertage, Urlaub? | Nicht berücksichtigt, nur die Öffnungszeiten gelten. | Im Protokoll nur als Wunsch genannt (W-03). |
| Welche Termine kann der Salon stornieren? | Alle, auch vergangene und bereits erledigte. | „Ich selbst muss jeden Termin jederzeit stornieren können“ |

### Schutz vor Doppelbuchungen

Prüfen und Speichern laufen in einer Transaktion. Zuerst werden die Zeilen aller infrage kommenden Personen mit `SELECT ... FOR UPDATE` gesperrt, erst danach wird auf Überschneidungen geprüft. Die Reihenfolge ist wichtig: MySQL legt beim ersten normalen `SELECT` fest, welchen Stand eine Transaktion sieht. Würde danach noch auf eine Sperre gewartet, blieben Termine unsichtbar, die in der Zwischenzeit gespeichert wurden.

### Sicherheit

- Datenbankzugang und Salon-Passwort stehen nur in der `.env`.
- Nach der Anmeldung bekommt der Browser ein zufälliges Token in einem `HttpOnly`-Cookie, gültig für 12 Stunden. Die Sitzungen liegen im Arbeitsspeicher, nach einem Neustart meldet man sich neu an.
- Nach 10 falschen Passwörtern ist die Anmeldung 5 Minuten für alle gesperrt.
- Der Stornocode wird mit `crypto.randomUUID()` erzeugt.
- Für den echten Betrieb gehört die Anwendung hinter HTTPS.

## Bekannte Grenzen

- Telefonische Termine kann der Salon noch nicht selbst eintragen. Im Protokoll wird das nicht verlangt, für den Alltag wäre es der nächste sinnvolle Schritt.
- Die Bestätigungs-E-Mail (W-01) wird in der Konsole ausgegeben, nicht verschickt.
- Mehrere Leistungen in einem Termin (W-02) und freie Tage pro Person (W-03) sind nicht umgesetzt.
