// routes/VerUsuariosServicio.js
const express = require('express');
const router = express.Router();
const sql = require('mssql');
const sqlConfig = require('../config/db');  // Asegúrate de que esta línea esté correcta

// Obtener la cantidad de usuarios registrados
router.get('/', async (req, res) => {
    try {
        const pool = await sql.connect(sqlConfig);  // Usamos sqlConfig aquí
        const result = await pool.request()
            .query('SELECT COUNT(*) AS TotalUsuarios FROM Usuario');  // Consulta a la tabla Usuario para contar los registros
        res.status(200).json({ TotalUsuarios: result.recordset[0].TotalUsuarios }); // Devuelve el total de usuarios
    } catch (err) {
        res.status(500).send({ message: err.message });  // Manejo de errores
    }
});

module.exports = router;
