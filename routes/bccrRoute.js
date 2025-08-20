const express = require('express');
const router = express.Router();
const { obtenerTipoCambio } = require('../controllers/tipoCambioController');

// Ruta para obtener el tipo de cambio
router.get('/tipo-cambio', obtenerTipoCambio);

module.exports = router;