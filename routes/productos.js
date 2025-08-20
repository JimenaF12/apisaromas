// routes/productos.js
const express = require('express');
const router = express.Router();
const sql = require('mssql');
const sqlConfig = require('../config/db'); // Ruta a la configuración de la base de datos

// GET /api/productos/obtener-productos
router.get('/obtener-productos', async (req, res) => {
  try {
    // Conexión con la base de datos
    await sql.connect(sqlConfig);

    // Consulta SQL para obtener todos los productos
    const result = await sql.query('SELECT * FROM Producto');

    // Enviar los productos como respuesta en formato JSON
    res.json(result.recordset);
  } catch (error) {
    // Manejo de errores si ocurre un problema con la consulta
    console.error('❌ Error al obtener productos:', error.message);
    res.status(500).json({ mensaje: 'Error al obtener productos', error: error.message });
  }
});

module.exports = router;
