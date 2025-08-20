const express   = require('express');
const router    = express.Router();
const sql       = require('mssql');
const sqlConfig = require('../config/db');  // Asegúrate de que esta línea esté correcta

// Obtener las reservas de mesa para una fecha específica
router.get('/reserva/fecha/:fecha', async (req, res) => {
    const { fecha } = req.params;
    try {
        const pool = await sql.connect(sqlConfig);  // Usa sqlConfig aquí
        const result = await pool.request()
            .input('Fecha', sql.DateTime, fecha)
            .query('SELECT * FROM Reserva WHERE Fecha = @Fecha');
        res.status(200).json(result.recordset);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
});

module.exports = router;
