// routes/reservar.js
const express   = require('express');
const router    = express.Router();
const sql       = require('mssql');
const sqlConfig = require('../config/db');

// routes/reservar.js
router.post('/', async (req, res) => {
  const { identificacion, correo, cantidad, fecha, hora } = req.body;

  // validación…
  try {
    await sql.connect(sqlConfig);
    const request = new sql.Request();

    request.input('Identificacion', sql.VarChar(20),  identificacion);
    request.input('Correo',         sql.VarChar(100), correo);
    request.input('Cantidad',       sql.Int,          cantidad);
    request.input('Fecha',          sql.Date,         fecha);
    // tratamos hora como cadena para evitar el Validation failed:
    request.input('Hora',           sql.VarChar,      hora);

    await request.execute('sp_GuardarReserva');
    res.json({ mensaje: 'Reserva registrada correctamente.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al registrar la reserva.', error: err.message });
  }
});

module.exports = router;
