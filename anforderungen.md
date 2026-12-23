# Anforderungsliste – Online-Terminbuchung Salon Schnittpunkt

Arten: F = Funktion, R = Regel, N = nicht-funktional, D = Daten, W = Wunsch

Quelle ist das Gesprächsprotokoll mit der Inhaberin Sabine Kowalski. Zitate stehen in Anführungszeichen. Alle Muss-Anforderungen sind umgesetzt, bei den Wünschen steht der Stand in der Spalte „Prüfung“.

## Funktionen

| ID | Anforderung | Fundstelle im Protokoll | Prio | Prüfung |
|---|---|---|---|---|
| F-01 | Kundinnen und Kunden buchen online selbst einen Termin. | „im Internet selbst einen Termin buchen können“ | Muss | Buchung über die Startseite ohne Salon-Login möglich |
| F-02 | Bei der Buchung wählt man Leistung, Person oder „egal“, Datum und Uhrzeit. | „viele wollen zu Mara oder zu Jonas“, „soll ‚egal‘ wählen können“ | Muss | Alle vier Auswahlen sind im Formular vorhanden |
| F-03 | Bei „egal“ wird automatisch eine freie Person zugewiesen, die die Leistung ausführen kann. | „dann nimmt die Anwendung jemanden, der frei ist“ | Muss | Färben mit „egal“ wird nie Jonas zugewiesen |
| F-04 | Kunden geben Name, Telefonnummer und E-Mail an, ein Konto ist nicht nötig. | „Name, Telefonnummer und E-Mail. Ein Konto mit Passwort will keiner“ | Muss | Buchung ohne Registrierung; fehlt ein Feld, erscheint eine Meldung |
| F-05 | Bekannte Kunden werden an der E-Mail wiedererkannt, ihre Daten bleiben gespeichert. | „Wer schon mal da war, soll nicht alles neu tippen müssen“ | Muss | Zweite Buchung mit gleicher E-Mail legt keinen neuen Kunden an |
| F-06 | Kunden können ohne Login stornieren, aber nur ihre eigenen Termine. | „Ohne Login, aber so, dass nicht jeder fremde Termine löschen kann“ | Muss | Storno nur mit gültigem Stornocode |
| F-07 | Der Salon kann jeden Termin jederzeit stornieren. | „Ich selbst muss jeden Termin jederzeit stornieren können“ | Muss | Storno im Salon-Bereich auch 1 Stunde vor Beginn möglich |
| F-08 | Stornierte Termine bleiben gespeichert und tragen einen Status. | „Die Termine will ich nicht löschen, ich möchte später noch sehen, was storniert wurde“ | Muss | Nach Storno steht der Termin mit Status „storniert“ in der Datenbank |
| F-09 | Der Salon markiert einen Termin als erledigt. | „wenn jemand da war, hake ich das ab“ | Muss | Button „Erledigt“ setzt den Status |
| F-10 | Der Salon sieht eine Tagesübersicht mit Zeit, Leistung, Kunde und Telefonnummer, eine Spalte pro Person. | „wer kommt wann, zu wem, wofür, mit Telefonnummer“, „pro Mitarbeiter eine Spalte“ | Muss | Übersicht zeigt drei Spalten mit allen Angaben |
| F-11 | Der Salon ändert Preise von Leistungen. | „Preise ändern sich mal, das möchte ich selbst anpassen können“ | Muss | Preisänderung im Salon-Bereich ist sofort auf der Buchungsseite sichtbar |
| F-12 | Die Buchungsseite bietet nur freie Startzeiten an. | „Dort reicht, dass ein Zeitfenster belegt ist“ | Muss | Belegte Zeiten erscheinen nicht in der Auswahl |
| F-13 | Nach der Buchung erhält der Kunde eine Bestätigung mit Stornocode. | „Ohne Login, aber so, dass nicht jeder fremde Termine löschen kann“ (abgeleitet: dafür braucht der Kunde den Code) | Muss | Bestätigung zeigt Termin und Code |
| F-14 | Der Salon legt neue Leistungen an. | „Auch neue Leistungen will ich selbst eintragen“ | Muss | Neue Leistung ist danach buchbar |
| F-15 | Die Anwendung speichert, welche Person welche Leistung ausführt. | „Wer welche Leistung macht, muss die Anwendung wissen“ | Muss | Tabelle mitarbeiter_leistung ist befüllt |
| F-16 | Der Salon blättert in der Tagesübersicht zwischen den Tagen. | „ich will durch die Tage blättern können“ | Muss | Buttons „vorheriger/nächster Tag“ laden die Übersicht neu |

## Regeln
| ID | Anforderung | Fundstelle im Protokoll | Prio | Prüfung |
|---|---|---|---|---|
| R-01 | Eine Person hat zur selben Zeit höchstens einen Termin, Doppelbuchungen sind ausgeschlossen. | „denselben Termin zweimal vergeben“, „jede Person nur einen Termin gleichzeitig hat“ | Muss | Zweite Buchung in überlappender Zeit → Ablehnung (409) |
| R-02 | Die Dauer der Leistung bestimmt, wie lange die Person belegt ist. | „Färben, das dauert 90 Minuten“ | Muss | Ende = Beginn + Dauer |
| R-03 | Termine beginnen im 15-Minuten-Raster. | „Gebucht wird im Viertelstundentakt“ | Muss | 10:07 wird abgelehnt |
| R-04 | Ein Termin liegt komplett in den Öffnungszeiten (Di–Fr 9–18 Uhr, Sa 9–14 Uhr, So und Mo geschlossen). | „Dienstag bis Freitag von 9 bis 18 Uhr, samstags von 9 bis 14 Uhr“, „Ein Termin muss komplett in die Öffnungszeit passen“ | Muss | Färben um 17:45 und montags nicht buchbar |
| R-05 | Nur Personen, die die Leistung anbieten, sind wählbar. | „sonst bucht jemand Färben bei Jonas“ | Muss | Jonas fehlt in der Auswahl bei Färben |
| R-06 | Buchbar ist nichts in der Vergangenheit, mit mindestens 2 Stunden Vorlauf und höchstens 3 Monate im Voraus. | „Nichts in der Vergangenheit“, „mindestens zwei Stunden vorher“, „drei Monate reichen“ | Muss | Buchung in 1 h und in 4 Monaten wird abgelehnt |
| R-07 | Kunden stornieren bis 24 Stunden vor Beginn selbst, danach nur der Salon. | „Bis 24 Stunden vorher darf die Kundschaft selbst stornieren, danach nur über mich“ | Muss | Storno per Code 23 h vorher → Ablehnung (403) |

## Nicht-funktionale Anforderungen
| ID | Anforderung | Fundstelle im Protokoll | Prio | Prüfung |
|---|---|---|---|---|
| N-01 | Der Salon-Bereich ist durch ein gemeinsames Passwort geschützt. | „ein Passwort für mich und das Team reicht“ | Muss | Salon-Routen ohne Login → 401 |
| N-02 | Die Buchungsseite zeigt keine Daten anderer Kunden, nur frei oder belegt. | „darf niemand sehen, wer sonst noch gebucht hat“ | Muss | Öffentliche API-Antworten enthalten keine Kundendaten |
| N-03 | Die Buchung ist jederzeit möglich, auch abends. | „auch abends um zehn“ | Muss | Buchung um 22 Uhr für einen späteren Tag funktioniert |
| N-04 | Kundendaten sieht nur das Salon-Team. | „Die Kundendaten sehe nur ich und mein Team“ | Muss | Telefon und E-Mail nur über Salon-Routen abrufbar |
| N-05 | Gleichzeitige Buchungen derselben Zeit dürfen nicht beide gespeichert werden. | „weil zwei Leute gleichzeitig angerufen haben“, „Das darf nie wieder passieren“ | Muss | Zwei parallele Anfragen → genau eine 201, eine 409 |
| N-06 | Passwort und Datenbankzugang liegen in einer .env-Datei, nicht im Code. | Nicht im Gespräch, Vorgabe aus dem Projektauftrag (Pflichtumfang) | Muss | Kein Passwort im Repository |

## Daten
| ID | Anforderung | Fundstelle im Protokoll | Prio | Prüfung |
|---|---|---|---|---|
| D-01 | Startdaten: Herrenschnitt 30 min/28 €, Damenschnitt 45 min/42 €, Waschen und Föhnen 30 min/22 €, Kinderschnitt 20 min/16 €, Bartpflege 15 min/12 €, Färben 90 min/75 €. | „Herrenschnitt, 30 Minuten, 28 Euro“ und die weiteren Angaben in derselben Antwort | Muss | schema.sql enthält alle 6 Leistungen |
| D-02 | Team: Sabine, Mara und Jonas. Sabine und Mara bieten alle Leistungen an, Jonas Herrenschnitt, Kinderschnitt, Bartpflege sowie Waschen und Föhnen. | „Wir sind zu dritt: Mara, Jonas und ich“, „Mara und ich färben, Jonas nicht“ | Muss | Zuordnungen in schema.sql |

## Wünsche
| ID | Anforderung | Fundstelle im Protokoll | Prio | Prüfung |
|---|---|---|---|---|
| W-01 | Bestätigungs-E-Mail nach der Buchung (Konsolenausgabe genügt). | „Schön wäre eine Bestätigungs-E-Mail“ | Kann | Nach Buchung erscheint die Mail in der Konsole (umgesetzt) |
| W-02 | Mehrere Leistungen in einem Termin, zum Beispiel Schnitt und Bart. | „Manche wollen Schnitt und Bart in einem Termin“ | Kann | – (nicht umgesetzt) |
| W-03 | Freie Tage pro Person. | „freie Tage pro Person wäre gut“ | Kann | An freien Tagen wird die Person nicht angeboten (nicht umgesetzt) |

## Nicht übernommen
- Instagram-Link („den könnte man verlinken“): Randbemerkung ohne Auftrag
- Kaffeemaschine: hat nichts mit der Anwendung zu tun
- Lena: fängt erst im Januar an, ist daher nicht in den Beispieldaten



(Die Anforderungsliste wurde mit KI überarbeitet)
