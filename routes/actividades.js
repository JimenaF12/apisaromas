const express = require('express');
const router = express.Router();
const sql = require('mssql');
const sqlConfig = require('../config/db');

// Ruta para obtener las reservas de mesas
router.get('/', async (req, res) => {
  const email = req.query.email;
  if (!email) return res.status(400).json({ mensaje: 'Falta parámetro email' });

  try {
    await sql.connect(sqlConfig);

    // Obtener reservas de mesa para el email
    const mesasRequest = new sql.Request();
    mesasRequest.input('Email', sql.VarChar(100), email);
    const mesasResult = await mesasRequest.execute('sp_ObtenerReservasMesaPorEmail');

    res.json({
      mesas: mesasResult.recordset,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al obtener reservas de mesas', error: err.message });
  }
});

module.exports = router;
