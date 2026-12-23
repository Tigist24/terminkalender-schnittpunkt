// datum im format JJJJ-MM-TT, datum mit uhrzeit im format 'JJJJ-MM-TT HH:MM:SS' (wie vom server)

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const langesDatum = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function preisText(preis) {
    return euro.format(preis)
}

export function datumAlsText(date) {
    const monat = String(date.getMonth() + 1).padStart(2, '0')
    const tag = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${monat}-${tag}`
}

export function heute() {
    return datumAlsText(new Date())
}

export function plusTage(datum, tage) {
    const date = new Date(datum + 'T00:00')
    date.setDate(date.getDate() + tage)
    return datumAlsText(date)
}

export function datumLang(datum) {
    return langesDatum.format(new Date(datum + 'T00:00'))
}

export function uhrzeit(datetime) {
    return datetime.slice(11, 16)
}

export function zeitraum(termin) {
    return `${uhrzeit(termin.beginn)} bis ${uhrzeit(termin.ende)} Uhr`
}
