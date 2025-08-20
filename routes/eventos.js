// routes/eventos.js
const express   = require('express');
const router    = express.Router();
const sql       = require('mssql');
const sqlConfig = require('../config/db');
const { randomUUID } = require('crypto');

// GET /api/eventos/
router.get('/', async (req, res) => {
  try {
    await sql.connect(sqlConfig);
    const result = await sql.query('SELECT * FROM Evento');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al cargar eventos', error: err.message });
  }
});

// GET /api/eventos/:id
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await sql.connect(sqlConfig);
    const result = await sql
      .request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Eventos WHERE Id = @id');

    if (!result.recordset.length)
      return res.status(404).json({ mensaje: 'Evento no encontrado' });

    res.json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al obtener el evento', error: err.message });
  }
});

// POST /api/eventos/registrar‑inscripcion

router.post('/registrar-inscripcion', async (req, res) => {
  const { ClienteId, Nombre, Telefono, Correo, EventoId } = req.body;

  try {
    await sql.connect(sqlConfig);
    const request = new sql.Request();
    request.input('ClienteId', sql.VarChar(20), ClienteId);
    request.input('Nombre',    sql.VarChar(100), Nombre);
    request.input('Telefono',  sql.VarChar(30),  Telefono);
    request.input('Correo',    sql.VarChar(100), Correo);
    request.input('EventoId',  sql.VarChar(20),  EventoId);

    await request.execute('SP_RegistrarInscripcion');
    res.json({ mensaje: 'Inscripción registrada correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al registrar la inscripción', error: err.message });
  }
});


module.exports = router;
