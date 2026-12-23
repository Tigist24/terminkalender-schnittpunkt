// anmeldung im salon-bereich: ein gemeinsames passwort, danach ein zufälliges token im cookie
import crypto from 'crypto'

const sitzung_stunden = 12
const max_fehlversuche = 10
const sperre_minuten = 5

export const cookieName = 'salon_sitzung'
export const cookieOptionen = {
    httpOnly: true,         // javascript im browser kommt nicht an das token
    sameSite: 'strict',     // andere seiten können keine anfragen mit dem cookie auslösen
    maxAge: sitzung_stunden * 60 * 60 * 1000
}

// liegt nur im arbeitsspeicher: nach einem neustart meldet sich das team neu an
const sitzungen = new Map()         // token -> ablaufzeit
let fehlversuche = 0
let gesperrtBis = 0

function hash(text) {
    return crypto.createHash('sha256').update(text).digest()
}

// timingSafeEqual braucht gleich lange werte, deshalb werden die hashes verglichen
function passwortStimmt(eingabe) {
    return crypto.timingSafeEqual(hash(eingabe), hash(process.env.SALON_PASSWORT))
}

// gibt { fehler, status } oder { token } zurück
export function anmelden(passwort) {
    if (Date.now() < gesperrtBis) {
        return { fehler: 'zu viele versuche, bitte in ' + sperre_minuten + ' minuten noch einmal', status: 429 }
    }
    if (typeof passwort !== 'string' || !passwortStimmt(passwort)) {
        fehlversuche++
        if (fehlversuche >= max_fehlversuche) {
            fehlversuche = 0
            gesperrtBis = Date.now() + sperre_minuten * 60 * 1000
        }
        return { fehler: 'das passwort stimmt nicht', status: 401 }
    }
    fehlversuche = 0
    const token = crypto.randomUUID()
    sitzungen.set(token, Date.now() + cookieOptionen.maxAge)
    return { token }
}

export function abmelden(token) {
    sitzungen.delete(token)
}

export function istAngemeldet(token) {
    const ablauf = sitzungen.get(token)
    if (!ablauf) {
        return false
    }
    if (ablauf < Date.now()) {
        sitzungen.delete(token)
        return false
    }
    return true
}

export function tokenAusCookie(req) {
    const cookies = (req.headers.cookie ?? '').split(';')
    for (const cookie of cookies) {
        const [name, wert] = cookie.trim().split('=')
        if (name === cookieName) {
            return wert
        }
    }
    return null
}
