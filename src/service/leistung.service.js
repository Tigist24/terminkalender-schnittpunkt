import { findAktive, findById, findAlleMitPersonen, erstellen, aendern, personenZuordnen } from "../repositories/leistung.repository.js"
import { findAll, findByLeistung } from "../repositories/mitarbeiter.repository.js"
import { pool } from "../util/db.js"

export async function aktiveLeistungen(){
    return await findAktive()
}

export async function mitarbeiterFuerLeistung(leistungId){
    const leistung = await findById(leistungId)
    if(!leistung || !leistung.aktiv){
        return { fehler: 'Diese Leistung gibt es nicht'}
    }
    return {personen : await findByLeistung(leistungId)}
}

export async function alleMitarbeiter(){
    return await findAll()
}

// für den salon-bereich: auch inaktive leistungen, mit den ids der personen
export async function alleLeistungen(){
    const zeilen = await findAlleMitPersonen()
    const leistungen = new Map()
    for(const { mitarbeiter_id, ...leistung } of zeilen){
        if(!leistungen.has(leistung.id)){
            leistungen.set(leistung.id, { ...leistung, aktiv: Boolean(leistung.aktiv), mitarbeiter_ids: [] })
        }
        if(mitarbeiter_id){
            leistungen.get(leistung.id).mitarbeiter_ids.push(mitarbeiter_id)
        }
    }
    return [...leistungen.values()]
}

// leistung und zuordnung zusammen speichern, oder gar nichts
// gibt { fehler, status } oder { id } zurück
async function speichern(leistung, leistungSchreiben){
    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()
        const id = await leistungSchreiben(conn)
        await personenZuordnen(conn, id, leistung.mitarbeiter_ids)
        await conn.commit()
        return { id }
    } catch (err) {
        await conn.rollback()
        if(err.code === 'ER_DUP_ENTRY'){
            return { fehler: 'Eine Leistung mit diesem Namen gibt es schon', status: 409 }
        }
        if(err.code === 'ER_NO_REFERENCED_ROW_2'){
            return { fehler: 'Diese Person gibt es nicht', status: 400 }
        }
        throw err
    } finally {
        conn.release()
    }
}

export async function leistungAnlegen(leistung){
    return await speichern(leistung, conn => erstellen(conn, leistung))
}

// bereits gebuchte termine behalten preis und ende, beides steht im termin
export async function leistungAendern(id, leistung){
    if(!await findById(id)){
        return { fehler: 'Diese Leistung gibt es nicht', status: 404 }
    }
    return await speichern(leistung, async conn => {
        await aendern(conn, id, leistung)
        return id
    })
}
