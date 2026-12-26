// alle regeln aus dem gespräch
import { findById as findLeistung } from "../repositories/leistung.repository.js"
import { findAll as findMitarbeiter, findByLeistung } from "../repositories/mitarbeiter.repository.js"
import { pool } from "../util/db.js"
import { terminErstellen, sperrePerson, hatUeberschneidung, anzahlAmTag, findByCode, findById, findByTag, stornieren, erledigen } from "../repositories/termin.repository.js"
import { uhrzeitZuMinuten, minutenZuUhrzeit, zuDatetime, datetimeZuDate, wochentag, wochentagName } from "../util/zeit.js"
import { speichern as speichereKunde } from "../repositories/kunde.repository.js"
import crypto from 'crypto'

const oeffnungszeiten = [
    null,                                   // sonntag (0) geschlossen
    null,                                   // montag (1) geschlossen
    { von: '09:00', bis: '18:00' },         // dienstag (2)
    { von: '09:00', bis: '18:00' },         // mittwoch (3)
    { von: '09:00', bis: '18:00' },         // donnerstag (4)
    { von: '09:00', bis: '18:00' },         // freitag (5)
    { von: '09:00', bis: '14:00' }          // samstag (6)
]

const minuten_takt = 15
const stunden_vorlauf = 2
const monate_voraus = 3
const storno_frist = 24



// heute + 3 monate. gibt es den tag im zielmonat nicht (30.11. -> 30.02.),
// gilt der letzte tag des monats
function spaetesterBeginn() {
    const spaeteste = new Date()
    const tag = spaeteste.getDate()
    spaeteste.setMonth(spaeteste.getMonth() + monate_voraus)
    if (spaeteste.getDate() != tag) {
        spaeteste.setDate(0)
    }
    return spaeteste
}

export function pruefeZeitRegeln(datum, startMinuten, dauer) {
    const offen = oeffnungszeiten[wochentag(datum)]
    if (!offen) {
        return 'Am ' + wochentagName(datum) + ' ist der Salon geschlossen'
    }
    if (startMinuten % minuten_takt != 0) {
        return 'Termine beginnen nur im Viertelstundentakt (9:00, 9:15...)'
    }
    if (startMinuten < uhrzeitZuMinuten(offen.von) || startMinuten + dauer > uhrzeitZuMinuten(offen.bis)) {
        return 'Der Termin muss komplett in die Öffnungszeit passen (' + offen.von + ' bis ' + offen.bis + ' Uhr)'
    }

    const beginn = datetimeZuDate(zuDatetime(datum, startMinuten))
    const frueheste = new Date(Date.now() + stunden_vorlauf * 60 * 60 * 1000)
    if (beginn < frueheste) {
        return 'Online geht es nur mindestens ' + stunden_vorlauf + ' Stunden vorher, kurzfristig bitte anrufen'
    }

    if (beginn > spaetesterBeginn()) {
        return 'Termine gehen höchstens ' + monate_voraus + ' Monate im Voraus'
    }
    return null
}


// welche personen kommen in frage: alle die die leistung machen, oder nur die gewünschte
async function moeglichePersonen(leistungId, mitarbeiterId) {
    const personen = await findByLeistung(leistungId)
    if (!mitarbeiterId) {
        return personen // "egal welche"
    }
    return personen.filter(person => person.id == mitarbeiterId)
}

// wenigste termine am tag zuerst, bei gleichstand bleibt die reihenfolge nach id
async function sortiereNachAuslastung(conn, personen, datum) {
    const mitAnzahl = []
    for (const person of personen) {
        const anzahl = await anzahlAmTag(conn, person.id, datum)
        mitAnzahl.push({ ...person, anzahl })
    }
    return mitAnzahl.sort((a, b) => a.anzahl - b.anzahl)
}

// gibt { fehler } oder { zeiten: ['09:00', '09:15', ...] } zurück
export async function freieZeiten(leistungId, datum, mitarbeiterId) {
    const leistung = await findLeistung(leistungId)
    if (!leistung || !leistung.aktiv) {
        return { fehler: 'Diese Leistung gibt es nicht' }
    }
    const personen = await moeglichePersonen(leistungId, mitarbeiterId)
    if (personen.length == 0) {
        return { fehler: 'Diese Person bietet die Leistung nicht an' }
    }
    const offen = oeffnungszeiten[wochentag(datum)]
    if (!offen) {
        return { zeiten: [] }
    }

   
    const dauer = leistung.dauer_minuten
    const zeiten = []

    for (let start = uhrzeitZuMinuten(offen.von); start + dauer <= uhrzeitZuMinuten(offen.bis); start += minuten_takt) {
        if (pruefeZeitRegeln(datum, start, dauer)) {
            continue 
        }

        const beginn = zuDatetime(datum, start)
        const ende = zuDatetime(datum, start +dauer)

        for (const person of personen){
            const belegt = await hatUeberschneidung(pool, person.id, beginn, ende)
            if(!belegt){
                zeiten.push(minutenZuUhrzeit(start))
                break
            }
        }
    }
    return { zeiten: zeiten }
}
////////
    // gibt { fehler, status } oder { termin } zurück
export async function buchen(daten) {
    const leistung = await findLeistung(daten.leistung_id)
    if (!leistung || !leistung.aktiv) {
        return { fehler: 'Diese Leistung gibt es nicht', status: 400 }
    }

    const start = uhrzeitZuMinuten(daten.uhrzeit)
    const regelNichtEingehalten = pruefeZeitRegeln(daten.datum, start, leistung.dauer_minuten)
    if (regelNichtEingehalten) {
        return { fehler: regelNichtEingehalten, status: 400 }
    }

    const personen = await moeglichePersonen(leistung.id, daten.mitarbeiter_id)
    if (personen.length == 0) {
        return { fehler: 'Diese Person bietet die Leistung nicht an', status: 400 }
    }

    const beginn = zuDatetime(daten.datum, start)
    const ende = zuDatetime(daten.datum, start + leistung.dauer_minuten)

    // ab hier alles über eine verbindung
    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()

        // erst ALLE personen sperren, dann prüfen: das erste normale SELECT legt den
        // lesestand der transaktion fest. würde danach noch auf eine sperre gewartet,
        // wären termine unsichtbar, die währenddessen gespeichert wurden (doppelbuchung).
        // die reihenfolge nach id verhindert deadlocks.
        for (const person of personen) {
            await sperrePerson(conn, person.id)
        }

        // bei "egal" bekommt die person den termin, die an dem tag am wenigsten hat
        const reihenfolge = await sortiereNachAuslastung(conn, personen, daten.datum)
        let gewaehlt = null
        for (const person of reihenfolge) {
            const belegt = await hatUeberschneidung(conn, person.id, beginn, ende)
            if (!belegt) {
                gewaehlt = person
                break
            }
        }
        if (!gewaehlt) {
            await conn.rollback()
            return { fehler: 'Dieses Zeitfenster ist schon belegt, bitte wähle ein anderes', status: 409 }
        }

        const kundeId = await speichereKunde(conn, daten)
        const stornoCode = crypto.randomUUID()
        await terminErstellen(conn, {
            kunde_id: kundeId,
            mitarbeiter_id: gewaehlt.id,
            leistung_id: leistung.id,
            beginn: beginn,
            ende: ende,
            preis: leistung.preis,
            storno_code: stornoCode
        })
        await conn.commit()

        return {
            termin: {
                leistung: leistung.name,
                mitarbeiter: gewaehlt.name,
                beginn: beginn,
                ende: ende,
                preis: leistung.preis,
                storno_code: stornoCode
            }
        }
    } catch (err) {
        await conn.rollback()
        throw err
    } finally {
        conn.release()
    }
}

// termin zum code, ohne interne id
export async function terminZumCode(code) {
    const termin = await findByCode(code)
    if (!termin) {
        return { fehler: 'Zu diesem Code gibt es keinen Termin' }
    }
    delete termin.id
    return { termin: termin }
}

// stornieren nur bis 24 stunden vorher
// gibt { fehler, status } oder {} zurück
export async function stornierenMitCode(code) {
    const termin = await findByCode(code)
    if (!termin) {
        return { fehler: 'Zu diesem Code gibt es keinen Termin', status: 404 }
    }
    if (termin.status != 'gebucht') {
        return { fehler: 'Dieser Termin ist schon ' + termin.status, status: 409 }
    }
    const grenze = new Date(Date.now() + storno_frist * 60 * 60 * 1000)
    if (datetimeZuDate(termin.beginn) < grenze) {
        return {
            fehler: 'Weniger als ' + storno_frist + ' Stunden vorher geht das nur telefonisch über den Salon',
            status: 403
        }
    }
    await stornieren(termin.id)
    return {}
}

// salon-bereich: alle termine eines tages und die personen für die spalten
export async function tagesuebersicht(datum) {
    return {
        personen: await findMitarbeiter(),
        termine: await findByTag(datum)
    }
}

// der salon darf jeden termin jederzeit stornieren, ohne 24-stunden-frist
// gibt { fehler, status } oder {} zurück
export async function terminStatusSetzen(id, status) {
    const termin = await findById(id)
    if (!termin) {
        return { fehler: 'Diesen Termin gibt es nicht', status: 404 }
    }
    if (termin.status == 'storniert' || termin.status == status) {
        return { fehler: 'Dieser Termin ist schon ' + termin.status, status: 409 }
    }
    if (status == 'storniert') {
        await stornieren(id)
        return {}
    }
    // wurde der termin gerade eben storniert, ändert erledigen() nichts mehr
    if (!await erledigen(id)) {
        return { fehler: 'Dieser Termin wurde gerade storniert', status: 409 }
    }
    return {}
}
