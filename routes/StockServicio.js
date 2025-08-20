// routes/StockServicios.js
const express = require('express');
const router = express.Router();
const sql = require('mssql');
const sqlConfig = require('../config/db');  // Asegúrate de que esta línea esté correcta

// Obtener el stock de varios productos por múltiples IDs
router.get('/', async (req, res) => {
    const ids = req.query.ids;  // Los IDs se pasan como una cadena de texto separada por comas (ej: 1,2,3)
    
    if (!ids) {
        return res.status(400).send({ message: 'Debe proporcionar una lista de IDs' });
    }

    const idArray = ids.split(',');  // Convertimos la cadena de IDs en un array
    try {
        const pool = await sql.connect(sqlConfig);  // Usa sqlConfig aquí
        
        // Creamos una consulta SQL que buscará todos los productos con los IDs proporcionados
        const result = await pool.request()
            .input('Ids', sql.VarChar, idArray.join(','))  // Unimos los IDs con comas
            .query('SELECT Id, Nombre, Stock FROM Producto WHERE Id IN (@Ids)');  // Consulta SQL con IN
        
        if (result.recordset.length > 0) {
            res.status(200).json(result.recordset);  // Devuelve todos los productos encontrados
        } else {
            res.status(404).send({ message: 'No se encontraron productos' });
        }
    } catch (err) {
        res.status(500).send({ message: err.message });  // Manejo de errores
    }
});

module.exports = router;  // Exporta el router para usarlo en server.js
