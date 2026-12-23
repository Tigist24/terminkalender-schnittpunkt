import express from 'express'
import {
    postLogin, postLogout, nurSalon, getTagesuebersicht, putStatus,
    getAlleLeistungen, getMitarbeiter, postLeistung, putLeistung
} from '../controller/salon.controller.js'

export const router = express.Router()

router.post('/login', postLogin)
router.post('/logout', postLogout)

// alles ab hier geht nur mit anmeldung
router.use(nurSalon)

router.get('/termine', getTagesuebersicht)
router.put('/termine/:id/status', putStatus)
router.get('/mitarbeiter', getMitarbeiter)
router.get('/leistungen', getAlleLeistungen)
router.post('/leistungen', postLeistung)
router.put('/leistungen/:id', putLeistung)

export default router
