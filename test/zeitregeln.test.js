// prüft die buchungsregeln ohne datenbank. "jetzt" ist festgelegt: dienstag, 17.11.2026, 10:00 uhr
import { test, before, after, mock } from 'node:test'
import assert from 'node:assert/strict'
import { pruefeZeitRegeln } from '../src/service/termin.service.js'
import { istDatum, istUhrzeit, uhrzeitZuMinuten } from '../src/util/zeit.js'

const jetzt = new Date(2026, 10, 17, 10, 0)
const pruefe = (datum, uhrzeit, dauer = 30) => pruefeZeitRegeln(datum, uhrzeitZuMinuten(uhrzeit), dauer)

before(() => mock.timers.enable({ apis: ['Date'], now: jetzt }))
after(() => mock.timers.reset())

test('R-03: nur im viertelstundentakt', () => {
    assert.equal(pruefe('2026-11-18', '10:15'), null)
    assert.match(pruefe('2026-11-18', '10:07'), /Viertelstundentakt/)
})

test('R-04: sonntag und montag geschlossen', () => {
    assert.match(pruefe('2026-11-22', '10:00'), /Sonntag/)
    assert.match(pruefe('2026-11-23', '10:00'), /Montag/)
})

test('R-04: termin passt komplett in die öffnungszeit', () => {
    assert.match(pruefe('2026-11-18', '08:45'), /Öffnungszeit/)
    assert.match(pruefe('2026-11-18', '17:45', 90), /Öffnungszeit/)
    assert.equal(pruefe('2026-11-18', '16:30', 90), null)
    assert.equal(pruefe('2026-11-21', '13:30', 30), null)
    assert.match(pruefe('2026-11-21', '13:45', 30), /Öffnungszeit/)
})

test('R-06: mindestens 2 stunden vorlauf, nichts in der vergangenheit', () => {
    assert.equal(pruefe('2026-11-17', '12:00'), null)
    assert.match(pruefe('2026-11-17', '11:45'), /2 Stunden/)
    assert.match(pruefe('2026-11-14', '10:00'), /2 Stunden/)
})

test('R-06: höchstens 3 monate im voraus', () => {
    assert.equal(pruefe('2027-02-17', '10:00'), null)
    assert.match(pruefe('2027-02-18', '10:00'), /3 Monate/)
})

test('ungültige datums- und zeitangaben', () => {
    assert.equal(istDatum('2026-11-17'), true)
    for (const falsch of ['2026-02-31', '17.11.2026', '', undefined]) {
        assert.equal(istDatum(falsch), false)
    }
    assert.equal(istUhrzeit('09:15'), true)
    assert.equal(istUhrzeit('24:00'), false)
})
