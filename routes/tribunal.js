const express = require('express');
const router = express.Router();
const { sql, config } = require('../config/db');

// Verifica si una cédula está en la tabla PersonasTribunal
router.get('/:cedula', async (req, res) => {
  const { cedula } = req.params;

  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('cedula', sql.VarChar(20), cedula)
      .query('SELECT * FROM PersonasTribunal WHERE Cedula = @cedula');

    if (result.recordset.length > 0) {
      res.status(200).json(result.recordset[0]); // Persona encontrada
    } else {
      res.status(404).json({ mensaje: 'No existe en el Tribunal' });
    }
  } catch (err) {
    console.error('Error al consultar el Tribunal:', err);
    res.status(500).json({ error: 'Error al consultar el Tribunal' });
  }
});

module.exports = router;
