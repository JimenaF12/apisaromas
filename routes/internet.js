const express = require('express');
const router = express.Router();
const { poolBanco } = require('../configdb');

// Endpoint para buscar pago pendiente de internet por teléfono
router.post('/buscar', (req, res) => {
    const { telefono } = req.body;
    if (!telefono) {
        return res.status(400).json({ success: false, message: "El número de teléfono es requerido." });
    }
    poolBanco.query(
        'SELECT id, telefono, monto FROM internet WHERE telefono = ? AND monto > 0 LIMIT 1',
        [telefono],
        (error, results) => {
            if (error) {
                console.error("Error al buscar internet:", error);
                return res.status(500).json({ success: false, message: error.sqlMessage || "Error en la base de datos" });
            }
            if (results.length === 0) {
                return res.json({ success: false, message: "No hay pago pendiente para este teléfono." });
            }
            res.json({ success: true, data: results });
        }
    );
});

// Endpoint para procesar el pago de internet usando teléfono y datos de tarjeta
router.post('/pagar', (req, res) => {
    const { telefono, numTarjeta, codSeguridad, fecVencimiento, numCuenta } = req.body;
    if (!telefono || !numTarjeta || !codSeguridad || !fecVencimiento || !numCuenta) {
        return res.status(400).json({ success: false, message: "Todos los datos son requeridos." });
    }
    poolBanco.query(
        'CALL sp_PagarInternetPorTelefono(?, ?, ?, ?, ?)',
        [telefono, numTarjeta, codSeguridad, fecVencimiento, numCuenta],
        (error, results) => {
            if (error) {
                console.error("Error en sp_PagarInternetPorTelefono:", error);
                return res.status(500).json({ success: false, message: error.sqlMessage || "Error en la base de datos" });
            }
            res.json({ success: true, message: results[0][0].mensaje });
        }
    );
});

module.exports = router;
