const express = require('express');
const router = express.Router();
const { sql, config } = require('../config/db');  // Importa la configuración de la base de datos

// Ruta para obtener países
router.get('/paises', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .query('EXEC ObtenerPaises');  // Ejecuta el procedimiento almacenado
        res.json(result.recordset);  // Devuelve los países como JSON
    } catch (err) {
        console.error('Error al obtener países:', err);
        res.status(500).json({ error: 'Error al obtener los países.' });
    }
});

// Ruta para obtener provincias por país
router.get('/provincias/:PaisId', async (req, res) => {
    const paisId = req.params.PaisId;
    if (!paisId || paisId == 0) {
        return res.status(400).json({ error: "ID de país inválido" });
    }
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('PaisId', sql.Int, paisId)
            .query('EXEC ObtenerProvincias @PaisId');
        res.json(result.recordset);
    } catch (err) {
        console.error('Error al obtener provincias:', err);
        res.status(500).json({ error: 'Error al obtener las provincias.' });
    }
});

// Ruta para obtener cantones basados en la provincia seleccionada
router.get('/cantones/:ProvinciaId', async (req, res) => {
    const provinciaId = req.params.ProvinciaId;
    console.log("Recibiendo provincia ID:", provinciaId);  // Asegúrate de que se recibe el valor correctamente

    if (!provinciaId || provinciaId == 0) {
        return res.status(400).json({ error: "ID de provincia inválido" });
    }

    try {
        const pool = await sql.connect(config);  // Conectar a la base de datos
        const result = await pool.request()
            .input('ProvinciaId', sql.Int, provinciaId)  // Proporciona el ID de la provincia
            .query('EXEC ObtenerCantones @ProvinciaId');  // Ejecuta el procedimiento almacenado ObtenerCantones
        res.json(result.recordset);  // Devuelve los cantones en formato JSON
    } catch (err) {
        console.error('Error al obtener cantones:', err);
        res.status(500).json({ error: 'Error al obtener los cantones.' });
    }
});

// Ruta para obtener distritos basados en el cantón seleccionado
router.get('/distritos/:CantonId', async (req, res) => {
    const cantonId = req.params.CantonId;
    console.log("Recibiendo cantón ID:", cantonId);  // Añadir un log para verificar qué se recibe

    // Verificar que cantonId sea válido
    if (!cantonId || cantonId == 0) {
        return res.status(400).json({ error: "ID de cantón inválido" });
    }

    try {
        const pool = await sql.connect(config);  // Conectar a la base de datos
        const result = await pool.request()
            .input('CantonId', sql.Int, cantonId)  // Proporciona el ID del cantón
            .query('EXEC ObtenerDistritos @CantonId');  // Ejecuta el procedimiento almacenado ObtenerDistritos
        res.json(result.recordset);  // Devuelve los distritos en formato JSON
    } catch (err) {
        console.error('Error al obtener distritos:', err);
        res.status(500).json({ error: 'Error al obtener los distritos.' });
    }
});

module.exports = router;
