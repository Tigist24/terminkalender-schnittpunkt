import { pool } from "../util/db.js"

export async function findAktive(){
    const [rows] = await pool.execute('SELECT * FROM leistung WHERE aktiv = TRUE ORDER BY name')
    return rows
}

export async function findById(id){
    const [rows] = await pool.execute('SELECT * FROM leistung WHERE id = ?', [id])
    return rows[0]
}

// eine zeile pro leistung und person, auch leistungen ohne person (LEFT JOIN)
export async function findAlleMitPersonen(){
    const [rows] = await pool.execute(`
        SELECT leistung.id, leistung.name, leistung.dauer_minuten, leistung.preis, leistung.aktiv,
               mitarbeiter_leistung.mitarbeiter_id
        FROM leistung
        LEFT JOIN mitarbeiter_leistung ON mitarbeiter_leistung.leistung_id = leistung.id
        ORDER BY leistung.aktiv DESC, leistung.name, mitarbeiter_leistung.mitarbeiter_id`)
    return rows
}

export async function erstellen(conn, leistung){
    const [result] = await conn.execute(
        'INSERT INTO leistung (name, dauer_minuten, preis, aktiv) VALUES (?, ?, ?, ?)',
        [leistung.name, leistung.dauer_minuten, leistung.preis, leistung.aktiv])
    return result.insertId
}

export async function aendern(conn, id, leistung){
    await conn.execute(
        'UPDATE leistung SET name = ?, dauer_minuten = ?, preis = ?, aktiv = ? WHERE id = ?',
        [leistung.name, leistung.dauer_minuten, leistung.preis, leistung.aktiv, id])
}

// alte zuordnung weg, neue rein
export async function personenZuordnen(conn, leistungId, mitarbeiterIds){
    await conn.execute('DELETE FROM mitarbeiter_leistung WHERE leistung_id = ?', [leistungId])
    for(const mitarbeiterId of mitarbeiterIds){
        await conn.execute(
            'INSERT INTO mitarbeiter_leistung (mitarbeiter_id, leistung_id) VALUES (?, ?)',
            [mitarbeiterId, leistungId])
    }
}
