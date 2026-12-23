import { ladeLeistungen, ladePersonen, ladeZeiten, bucheTermin } from './api.js'
import { preisText, datumAlsText, heute, plusTage, datumLang, zeitraum } from './format.js'
import { hole, element, radio, zeigeMeldung, versteckeMeldung, zeigeDaten } from './dom.js'

const speicherName = 'schnittpunkt-kontakt'
const meldung = hole('meldung')

// was bisher gewählt wurde
const wahl = { leistung: null, person: 'egal', datum: heute(), uhrzeit: null }
let letzteAnfrage = 0

// ---------- schritt 1 und 2: leistung und person ----------

async function zeigeLeistungen() {
    const leistungen = await ladeLeistungen()
    hole('leistungen').replaceChildren(...leistungen.map(leistung =>
        radio('leistung', leistung.id, [
            element('strong', { textContent: leistung.name }),
            element('small', { textContent: `${leistung.dauer_minuten} Min.` }),
            element('b', { textContent: preisText(leistung.preis) })
        ], () => ausfuehren(() => waehleLeistung(leistung)))))
}

async function waehleLeistung(leistung) {
    wahl.leistung = leistung
    wahl.person = 'egal'
    const personen = await ladePersonen(leistung.id)
    if (wahl.leistung !== leistung) {
        return // inzwischen wurde etwas anderes angeklickt
    }
    const auswahl = [{ id: 'egal', name: 'Egal, wer frei ist' }, ...personen]
    hole('personen').replaceChildren(...auswahl.map(person =>
        radio('person', person.id, [person.name], () => {
            wahl.person = person.id
            ausfuehren(zeigeZeiten)
        })))
    hole('personen').querySelector('input').checked = true
    hole('schritt-person').hidden = false
    hole('schritt-zeit').hidden = false
    await zeigeZeiten()
}

// ---------- schritt 3: datum und uhrzeit ----------

function spaetesterTag() {
    const date = new Date()
    const tag = date.getDate()
    date.setMonth(date.getMonth() + 3)
    if (date.getDate() !== tag) {
        date.setDate(0)
    }
    return datumAlsText(date)
}

function waehleTag(datum) {
    if (!datum || datum < heute() || datum > spaetesterTag()) {
        hole('datum').value = wahl.datum
        return zeigeMeldung(meldung, 'Termine gibt es ab heute und höchstens drei Monate im Voraus.')
    }
    wahl.datum = datum
    ausfuehren(zeigeZeiten)
}

async function zeigeZeiten() {
    wahl.uhrzeit = null
    hole('schritt-kontakt').hidden = true
    hole('datum').value = wahl.datum
    hole('datum-text').textContent = datumLang(wahl.datum)
    hole('tag-zurueck').disabled = wahl.datum <= heute()
    hole('tag-vor').disabled = wahl.datum >= spaetesterTag()

    // bei schnellem klicken zählt nur die letzte anfrage
    const nummer = ++letzteAnfrage
    const zeiten = await ladeZeiten(wahl.leistung.id, wahl.person, wahl.datum)
    if (nummer !== letzteAnfrage) {
        return
    }
    if (zeiten.length === 0) {
        hole('zeiten').replaceChildren(element('p', {
            textContent: 'An diesem Tag ist online nichts mehr frei oder der Salon ist geschlossen. Mit › kommst du zum nächsten Tag.'
        }))
        return
    }
    hole('zeiten').replaceChildren(...zeiten.map(zeit =>
        radio('uhrzeit', zeit, [zeit], waehleUhrzeit)))
}

// ---------- schritt 4: kontaktdaten und buchen ----------

function waehleUhrzeit(zeit) {
    versteckeMeldung(meldung)
    wahl.uhrzeit = zeit
    hole('zusammenfassung').textContent =
        `${wahl.leistung.name} am ${datumLang(wahl.datum)} um ${zeit} Uhr, ${preisText(wahl.leistung.preis)}`
    hole('schritt-kontakt').hidden = false
}

function pruefeKontakt({ name, telefon, email }) {
    if (name.length < 2) {
        return ['name', 'Bitte gib deinen Namen an.']
    }
    if (!/^[0-9 +\/()-]{6,30}$/.test(telefon)) {
        return ['telefon', 'Bitte gib eine gültige Telefonnummer an, zum Beispiel 0151 2345678.']
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return ['email', 'Bitte gib eine gültige E-Mail-Adresse an, zum Beispiel name@beispiel.de.']
    }
    return null
}

async function buchen() {
    const kontakt = {
        name: hole('name').value.trim(),
        telefon: hole('telefon').value.trim(),
        email: hole('email').value.trim()
    }
    const problem = pruefeKontakt(kontakt)
    if (problem) {
        zeigeMeldung(meldung, problem[1])
        return hole(problem[0]).focus()
    }

    hole('absenden').disabled = true
    try {
        const termin = await bucheTermin({
            leistung_id: wahl.leistung.id,
            mitarbeiter_id: wahl.person,
            datum: wahl.datum,
            uhrzeit: wahl.uhrzeit,
            ...kontakt
        })
        merkeKontakt(kontakt)
        zeigeBestaetigung(termin)
    } catch (fehler) {
        if (fehler.status !== 409) {
            throw fehler
        }
        // jemand war schneller: freie zeiten neu laden, die kontaktdaten bleiben stehen
        await zeigeZeiten()
        zeigeMeldung(meldung, 'Diese Zeit wurde gerade vergeben. Bitte wähle eine andere, deine Angaben bleiben erhalten.')
    } finally {
        hole('absenden').disabled = false
    }
}

function zeigeBestaetigung(termin) {
    zeigeDaten(hole('bestaetigung-daten'), [
        ['Leistung', termin.leistung],
        ['Bei', termin.mitarbeiter],
        ['Tag', datumLang(termin.beginn.slice(0, 10))],
        ['Zeit', zeitraum(termin)],
        ['Preis', preisText(termin.preis)]
    ])
    hole('storno-code').textContent = termin.storno_code
    // hinter # bleibt der code im browser und landet in keinem server-log
    hole('storno-link').href = 'storno.html#' + termin.storno_code
    hole('buchung').hidden = true
    hole('bestaetigung').hidden = false
    hole('bestaetigung').focus()
    window.scrollTo(0, 0)
}

// ---------- kontaktdaten merken, nur auf wunsch und nur in diesem browser ----------

function merkeKontakt(kontakt) {
    try {
        if (hole('merken').checked) {
            localStorage.setItem(speicherName, JSON.stringify(kontakt))
        } else {
            localStorage.removeItem(speicherName)
        }
    } catch {
        // speicher gesperrt (z.b. privater modus): dann eben ohne
    }
}

function fuelleKontakt() {
    try {
        const kontakt = JSON.parse(localStorage.getItem(speicherName))
        if (kontakt) {
            hole('name').value = kontakt.name
            hole('telefon').value = kontakt.telefon
            hole('email').value = kontakt.email
            hole('merken').checked = true
        }
    } catch {
        // nichts gespeichert oder nicht lesbar
    }
}

// ---------- start ----------

async function ausfuehren(aktion) {
    versteckeMeldung(meldung)
    try {
        await aktion()
    } catch (fehler) {
        zeigeMeldung(meldung, fehler.message)
    }
}

hole('datum').min = heute()
hole('datum').max = spaetesterTag()
hole('datum').addEventListener('change', event => waehleTag(event.target.value))
hole('tag-zurueck').addEventListener('click', () => waehleTag(plusTage(wahl.datum, -1)))
hole('tag-vor').addEventListener('click', () => waehleTag(plusTage(wahl.datum, 1)))
hole('buchung').addEventListener('submit', event => {
    event.preventDefault()
    if (wahl.uhrzeit) {
        ausfuehren(buchen)
    }
})
hole('code-kopieren').addEventListener('click', async event => {
    const knopf = event.target
    try {
        await navigator.clipboard.writeText(hole('storno-code').textContent)
        knopf.textContent = 'Kopiert'
    } catch {
        // geht nur über https oder localhost
        knopf.textContent = 'Bitte von Hand markieren'
    }
})

fuelleKontakt()
ausfuehren(zeigeLeistungen)
