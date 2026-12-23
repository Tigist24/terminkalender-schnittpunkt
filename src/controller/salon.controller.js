// fehler in den async-funktionen reicht express 5 an die fehlerbehandlung in index.js weiter
import { anmelden, abmelden, istAngemeldet, tokenAusCookie, cookieName, cookieOptionen } from '../util/sitzung.js'
import { istDatum } from '../util/zeit.js'
import { tagesuebersicht, terminStatusSetzen } from '../service/termin.service.js'
import { alleLeistungen, alleMitarbeiter, leistungAnlegen, leistungAendern } from '../service/leistung.service.js'

export function postLogin(req, res) {
    const ergebnis = anmelden(req.body?.passwort)
    if (ergebnis.fehler) {
        return res.status(ergebnis.status).json({ error: ergebnis.fehler })
    }
    res.cookie(cookieName, ergebnis.token, cookieOptionen)
    res.status(200).json({ message: 'angemeldet' })
}

export function postLogout(req, res) {
    abmelden(tokenAusCookie(req))
    res.clearCookie(cookieName)
    res.status(200).json({ message: 'abgemeldet' })
}

// middleware: lässt nur angemeldete durch
export function nurSalon(req, res, next) {
    if (!istAngemeldet(tokenAusCookie(req))) {
        return res.status(401).json({ error: 'bitte zuerst anmelden' })
    }
    next()
}

export async function getTagesuebersicht(req, res) {
    if (!istDatum(req.query.datum)) {
        return res.status(400).json({ error: 'datum bitte als JJJJ-MM-TT' })
    }
    res.status(200).json(await tagesuebersicht(req.query.datum))
}

export async function putStatus(req, res) {
    const id = Number(req.params.id)
    const status = req.body?.status
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'ungültiger termin' })
    }
    if (status !== 'erledigt' && status !== 'storniert') {
        return res.status(400).json({ error: 'status muss erledigt oder storniert sein' })
    }
    const ergebnis = await terminStatusSetzen(id, status)
    if (ergebnis.fehler) {
        return res.status(ergebnis.status).json({ error: ergebnis.fehler })
    }
    res.status(200).json({ message: 'der termin ist jetzt ' + status })
}

export async function getMitarbeiter(_req, res) {
    res.status(200).json(await alleMitarbeiter())
}

export async function getAlleLeistungen(_req, res) {
    res.status(200).json(await alleLeistungen())
}

// gibt { fehler } oder { leistung } zurück
function leistungAusEingabe(body) {
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const dauer = body?.dauer_minuten
    const preis = body?.preis
    const personen = body?.mitarbeiter_ids
    const aktiv = body?.aktiv ?? true

    if (name.length < 2 || name.length > 100) {
        return { fehler: 'bitte einen namen mit 2 bis 100 zeichen angeben' }
    }
    // länger als 9 stunden passt in keinen öffnungstag
    if (!Number.isInteger(dauer) || dauer < 15 || dauer > 540) {
        return { fehler: 'die dauer muss zwischen 15 und 540 minuten liegen' }
    }
    if (typeof preis !== 'number' || !(preis >= 0 && preis <= 9999)) {
        return { fehler: 'der preis muss zwischen 0 und 9999 euro liegen' }
    }
    if (typeof aktiv !== 'boolean') {
        return { fehler: 'aktiv muss true oder false sein' }
    }
    if (!Array.isArray(personen) || personen.length == 0 || !personen.every(Number.isInteger)) {
        return { fehler: 'bitte mindestens eine person auswählen, die das anbietet' }
    }
    return {
        leistung: {
            name, dauer_minuten: dauer, preis: preis.toFixed(2), aktiv,
            mitarbeiter_ids: [...new Set(personen)]
        }
    }
}

export async function postLeistung(req, res) {
    const eingabe = leistungAusEingabe(req.body)
    if (eingabe.fehler) {
        return res.status(400).json({ error: eingabe.fehler })
    }
    const ergebnis = await leistungAnlegen(eingabe.leistung)
    if (ergebnis.fehler) {
        return res.status(ergebnis.status).json({ error: ergebnis.fehler })
    }
    res.status(201).json({ id: ergebnis.id })
}

export async function putLeistung(req, res) {
    const id = Number(req.params.id)
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'ungültige leistung' })
    }
    const eingabe = leistungAusEingabe(req.body)
    if (eingabe.fehler) {
        return res.status(400).json({ error: eingabe.fehler })
    }
    const ergebnis = await leistungAendern(id, eingabe.leistung)
    if (ergebnis.fehler) {
        return res.status(ergebnis.status).json({ error: ergebnis.fehler })
    }
    res.status(200).json({ message: 'die leistung wurde gespeichert' })
}
