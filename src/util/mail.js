// bestätigungsmail (W-01): wird in der konsole ausgegeben statt verschickt
export function sendeBestaetigung(kunde, termin) {
    const [datum, uhrzeit] = termin.beginn.split(' ')
    const [jahr, monat, tag] = datum.split('-')
    // zeilenumbrüche raus, damit niemand über den namen zeilen ins log schreiben kann
    const name = kunde.name.replace(/\s+/g, ' ')
    console.log(`
----- E-Mail -----
An: ${kunde.email}
Betreff: Dein Termin im Salon Schnittpunkt

Hallo ${name},

dein Termin steht: ${termin.leistung} bei ${termin.mitarbeiter}
am ${tag}.${monat}.${jahr} um ${uhrzeit.slice(0, 5)} Uhr, ${termin.preis.replace('.', ',')} Euro.

Stornieren kannst du bis 24 Stunden vorher auf der Seite
"Termin stornieren" mit diesem Code: ${termin.storno_code}

Dein Team vom Schnittpunkt
------------------`)
}
