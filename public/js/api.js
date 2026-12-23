// alle anfragen an das backend. fehler kommen als Error mit verständlicher meldung und status zurück

async function anfrage(pfad, methode = 'GET', daten) {
    const optionen = { method: methode }
    if (daten !== undefined) {
        optionen.headers = { 'Content-Type': 'application/json' }
        optionen.body = JSON.stringify(daten)
    }

    let antwort
    try {
        antwort = await fetch('/api' + pfad, optionen)
    } catch {
        throw new Error('Der Server ist gerade nicht erreichbar. Bitte versuch es gleich noch einmal.')
    }

    const inhalt = await antwort.json().catch(() => null)
    if (!antwort.ok) {
        const fehler = new Error((inhalt?.error ?? 'Da ist etwas schiefgelaufen') + '.')
        fehler.status = antwort.status
        throw fehler
    }
    return inhalt
}

// buchungsseite
export const ladeLeistungen = () => anfrage('/leistungen')
export const ladePersonen = leistungId => anfrage(`/leistungen/${leistungId}/mitarbeiter`)
export const ladeZeiten = (leistungId, mitarbeiterId, datum) =>
    anfrage('/zeiten?' + new URLSearchParams({ leistung_id: leistungId, mitarbeiter_id: mitarbeiterId, datum }))
export const bucheTermin = daten => anfrage('/termine', 'POST', daten)

// stornoseite
export const ladeTermin = code => anfrage('/termine/' + encodeURIComponent(code))
export const storniereTermin = code => anfrage(`/termine/${encodeURIComponent(code)}/storno`, 'PUT')

// salon-bereich
export const anmelden = passwort => anfrage('/salon/login', 'POST', { passwort })
export const abmelden = () => anfrage('/salon/logout', 'POST')
export const ladeTag = datum => anfrage('/salon/termine?' + new URLSearchParams({ datum }))
export const setzeStatus = (id, status) => anfrage(`/salon/termine/${id}/status`, 'PUT', { status })
export const ladeMitarbeiter = () => anfrage('/salon/mitarbeiter')
export const ladeAlleLeistungen = () => anfrage('/salon/leistungen')
export const speichereLeistung = (id, daten) =>
    id ? anfrage('/salon/leistungen/' + id, 'PUT', daten) : anfrage('/salon/leistungen', 'POST', daten)
