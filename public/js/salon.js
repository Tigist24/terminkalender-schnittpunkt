import {
    anmelden, abmelden, ladeTag, setzeStatus, ladeMitarbeiter, ladeAlleLeistungen, speichereLeistung
} from './api.js'
import { preisText, heute, plusTage, datumLang, uhrzeit } from './format.js'
import { hole, element, zeigeMeldung, versteckeMeldung } from './dom.js'

const meldung = hole('meldung')
const formMeldung = hole('form-meldung')

let tag = heute()
let team = []
let bearbeiteteId = null    // null = neue leistung
let letzteAnfrage = 0

// ---------- anmeldung ----------

function zeigeLogin() {
    hole('bereich').hidden = true
    hole('abmelden').hidden = true
    // kundendaten nicht versteckt in der seite stehen lassen
    hole('spalten').replaceChildren()
    hole('login').hidden = false
    hole('passwort').focus()
}

async function zeigeBereich() {
    team = await ladeMitarbeiter()
    zeigePersonenAuswahl()
    leereFormular()
    await Promise.all([zeigeTag(), zeigeLeistungen()])
    hole('login').hidden = true
    hole('bereich').hidden = false
    hole('abmelden').hidden = false
}

// führt eine aktion aus und zeigt fehler an. ist die sitzung abgelaufen, geht es zum login
async function ausfuehren(aktion, ziel = meldung) {
    versteckeMeldung(meldung)
    versteckeMeldung(formMeldung)
    try {
        await aktion()
    } catch (fehler) {
        if (fehler.status === 401 && hole('login').hidden) {
            zeigeLogin()
            return zeigeMeldung(meldung, 'Bitte melde dich an.', 'hinweis')
        }
        zeigeMeldung(ziel, fehler.message)
    }
}

// ---------- tagesübersicht ----------

async function zeigeTag() {
    const nummer = ++letzteAnfrage
    const { personen, termine } = await ladeTag(tag)
    if (nummer !== letzteAnfrage) {
        return
    }
    hole('datum').value = tag
    hole('tag-titel').textContent = datumLang(tag)
    hole('spalten').replaceChildren(...personen.map(person =>
        spalte(person, termine.filter(termin => termin.mitarbeiter_id === person.id))))
}

function spalte(person, termine) {
    const inhalt = termine.length > 0
        ? termine.map(terminKarte)
        : [element('p', { className: 'leer', textContent: 'Keine Termine' })]
    return element('section', { className: 'spalte' },
        element('h2', { textContent: person.name }), ...inhalt)
}

function terminKarte(termin) {
    const karte = element('article', { className: 'termin ' + termin.status },
        element('p', { className: 'zeit', textContent: `${uhrzeit(termin.beginn)} – ${uhrzeit(termin.ende)}` }),
        element('h3', { textContent: termin.kunde }),
        element('p', { textContent: termin.leistung }),
        element('a', { href: 'tel:' + termin.telefon.replace(/[^0-9+]/g, ''), textContent: termin.telefon }))

    if (termin.status !== 'gebucht') {
        karte.append(element('p', { className: 'status', textContent: termin.status }))
    }
    if (termin.status !== 'storniert') {
        karte.append(terminKnoepfe(termin))
    }
    return karte
}

function terminKnoepfe(termin) {
    const knoepfe = element('div', { className: 'knoepfe' })
    if (termin.status === 'gebucht') {
        const erledigt = element('button', { type: 'button', className: 'knopf-leise', textContent: 'Erledigt' })
        erledigt.addEventListener('click', () => aendereStatus(termin, 'erledigt'))
        knoepfe.append(erledigt)
    }
    const storno = element('button', { type: 'button', className: 'knopf-leise warnung', textContent: 'Stornieren' })
    storno.addEventListener('click', () => {
        if (confirm(`Termin von ${termin.kunde} um ${uhrzeit(termin.beginn)} Uhr stornieren?`)) {
            aendereStatus(termin, 'storniert')
        }
    })
    knoepfe.append(storno)
    return knoepfe
}

function aendereStatus(termin, status) {
    ausfuehren(async () => {
        await setzeStatus(termin.id, status)
        await zeigeTag()
        zeigeMeldung(meldung, `Der Termin von ${termin.kunde} ist jetzt ${status}.`, 'erfolg')
    })
}

function blaettere(datum) {
    if (datum) {
        tag = datum
        ausfuehren(zeigeTag)
    }
}

// ---------- leistungen ----------

async function zeigeLeistungen() {
    const leistungen = await ladeAlleLeistungen()
    hole('leistungen').replaceChildren(...leistungen.map(leistungZeile))
}

function leistungZeile(leistung) {
    const namen = team.filter(person => leistung.mitarbeiter_ids.includes(person.id)).map(person => person.name)
    const bearbeiten = element('button', { type: 'button', className: 'knopf-leise', textContent: 'Ändern' })
    bearbeiten.setAttribute('aria-label', leistung.name + ' ändern')
    bearbeiten.addEventListener('click', () => fuelleFormular(leistung))
    return element('tr', { className: leistung.aktiv ? '' : 'inaktiv' },
        element('td', { textContent: leistung.name + (leistung.aktiv ? '' : ' (nicht buchbar)') }),
        element('td', { textContent: leistung.dauer_minuten + ' Min.' }),
        element('td', { textContent: preisText(leistung.preis) }),
        element('td', { textContent: namen.join(', ') }),
        element('td', {}, bearbeiten))
}

function zeigePersonenAuswahl() {
    hole('l-personen').replaceChildren(...team.map(person =>
        element('label', { className: 'haken' },
            element('input', { type: 'checkbox', value: person.id }), person.name)))
}

function personenHaken() {
    return [...hole('l-personen').querySelectorAll('input')]
}

function leereFormular() {
    bearbeiteteId = null
    hole('leistung-form').reset()
    hole('form-titel').textContent = 'Neue Leistung'
    hole('form-abbrechen').hidden = true
    versteckeMeldung(formMeldung)
}

function fuelleFormular(leistung) {
    leereFormular()
    bearbeiteteId = leistung.id
    hole('form-titel').textContent = leistung.name + ' ändern'
    hole('l-name').value = leistung.name
    hole('l-dauer').value = leistung.dauer_minuten
    hole('l-preis').value = leistung.preis
    hole('l-aktiv').checked = leistung.aktiv
    personenHaken().forEach(haken => { haken.checked = leistung.mitarbeiter_ids.includes(Number(haken.value)) })
    hole('form-abbrechen').hidden = false
    hole('l-preis').focus()
}

async function speichere() {
    // valueAsNumber ist bei leerem feld NaN, das wird im json zu null und vom server abgelehnt
    const name = hole('l-name').value.trim()
    await speichereLeistung(bearbeiteteId, {
        name,
        dauer_minuten: hole('l-dauer').valueAsNumber,
        preis: hole('l-preis').valueAsNumber,
        aktiv: hole('l-aktiv').checked,
        mitarbeiter_ids: personenHaken().filter(haken => haken.checked).map(haken => Number(haken.value))
    })
    leereFormular()
    await zeigeLeistungen()
    zeigeMeldung(formMeldung, `„${name}“ wurde gespeichert.`, 'erfolg')
}

// ---------- start ----------

hole('login').addEventListener('submit', event => {
    event.preventDefault()
    ausfuehren(async () => {
        await anmelden(hole('passwort').value)
        hole('passwort').value = ''
        await zeigeBereich()
    })
})
hole('abmelden').addEventListener('click', () => ausfuehren(async () => {
    await abmelden()
    zeigeLogin()
}))
hole('tag-zurueck').addEventListener('click', () => blaettere(plusTage(tag, -1)))
hole('tag-vor').addEventListener('click', () => blaettere(plusTage(tag, 1)))
hole('tag-heute').addEventListener('click', () => blaettere(heute()))
hole('datum').addEventListener('change', event => blaettere(event.target.value))
hole('form-abbrechen').addEventListener('click', leereFormular)
hole('leistung-form').addEventListener('submit', event => {
    event.preventDefault()
    ausfuehren(speichere, formMeldung)
})

ausfuehren(zeigeBereich)
