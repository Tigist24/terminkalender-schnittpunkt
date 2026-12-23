import 'dotenv/config'
import express from 'express'
import { router as terminRouter } from './src/router/termin.router.js'

import leistungRouter  from './src/router/leistung.router.js'
import salonRouter from './src/router/salon.router.js'

const PORT = process.env.PORT || 3000

if (!process.env.SALON_PASSWORT) {
    console.error('SALON_PASSWORT fehlt, bitte in der .env eintragen (vorlage: .env.example)')
    process.exit(1)
}

const app = express()

app.use(express.json())
app.use(express.static('public'))

app.use('/api/leistungen', leistungRouter)
app.use('/api/salon', salonRouter)
app.use('/api', terminRouter)
app.use('/api', (_req, res)=> {
    res.status(404).json({error: "keine route gefunden"})
})

// fängt alles ab, was die controller nicht selbst behandeln, z.b. kaputtes json
app.use((err, _req, res, _next) => {
    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({error: "die anfrage ist ungültig"})
    }
    console.error(err)
    res.status(500).json({error: "da ist etwas schiefgelaufen"})
})

app.listen(PORT, () => { console.log(`Server läuft auf http://localhost:${PORT}`)})