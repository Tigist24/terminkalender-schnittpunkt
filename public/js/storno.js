import { ladeTermin, storniereTermin } from './api.js'
import { preisText, datumLang, zeitraum } from './format.js'
import { hole, zeigeMeldung, versteckeMeldung, zeigeDaten } from './dom.js'

const meldung = hole('meldung')
let aktuellerCode = null

async function zeigeTermin() {
    versteckeMeldung(meldung)
    hole('termin').hidden = true
    const code = hole('code').value.trim()
    if (!code) {
        return zeigeMeldung(meldung, 'Bitte gib deinen Stornocode ein.')
    }
    try {
        const termin = await ladeTermin(code)
        aktuellerCode = code
        zeigeDaten(hole('termin-daten'), [
            ['Leistung', termin.leistung],
            ['Bei', termin.mitarbeiter],
            ['Tag', datumLang(termin.beginn.slice(0, 10))],
            ['Zeit', zeitraum(termin)],
            ['Preis', preisText(termin.preis)],
            ['Status', termin.status]
        ])
        hole('stornieren').hidden = termin.status !== 'gebucht'
        hole('termin').hidden = false
    } catch (fehler) {
        zeigeMeldung(meldung, fehler.message)
    }
}

async function storniere() {
    versteckeMeldung(meldung)
    hole('stornieren').disabled = true
    try {
        await storniereTermin(aktuellerCode)
        hole('termin').hidden = true
        zeigeMeldung(meldung, 'Dein Termin wurde storniert.', 'erfolg')
    } catch (fehler) {
        zeigeMeldung(meldung, fehler.message)
    } finally {
        hole('stornieren').disabled = false
    }
}

hole('suche').addEventListener('submit', event => {
    event.preventDefault()
    zeigeTermin()
})
hole('stornieren').addEventListener('click', storniere)

// link aus der bestätigung: storno.html#code
if (location.hash.length > 1) {
    hole('code').value = location.hash.slice(1)
    zeigeTermin()
}
