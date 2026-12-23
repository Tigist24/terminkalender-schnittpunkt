// kleine helfer für die darstellung. texte landen immer als text im dokument, nie als html,
// damit eingaben von kunden keinen code einschleusen können

export function hole(id) {
    return document.getElementById(id)
}

export function element(tag, eigenschaften = {}, ...kinder) {
    const neu = Object.assign(document.createElement(tag), eigenschaften)
    neu.append(...kinder)
    return neu
}

export function zeigeMeldung(ziel, text, art = 'fehler') {
    ziel.textContent = text
    ziel.className = 'meldung ' + art
    ziel.hidden = false
}

export function versteckeMeldung(ziel) {
    ziel.hidden = true
}

// auswahlknopf aus einem radio-input und seiner beschriftung
export function radio(gruppe, wert, inhalt, beiAuswahl) {
    const input = element('input', { type: 'radio', name: gruppe, value: wert })
    input.addEventListener('change', () => beiAuswahl(wert))
    return element('label', {}, input, element('span', {}, ...inhalt))
}

export function zeigeDaten(liste, zeilen) {
    liste.replaceChildren(...zeilen.flatMap(([begriff, wert]) =>
        [element('dt', { textContent: begriff }), element('dd', { textContent: wert })]))
}
