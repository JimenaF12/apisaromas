const express = require('express');
const router = express.Router();
const { poolBanco } = require('../config/configdb');

router.post('/', (req, res) => {
    // Lógica para realizar la compra...
    // Por ejemplo:
    const { numTarjeta, codSeguridad,monto, descripcion, idComercio } = req.body;
    poolBanco.query(
        'CALL sp_AgregarPago(?, ?, ?, ?, ?)',
        [numTarjeta, codSeguridad,monto, descripcion, idComercio],
        (error, results) => {
            if (error) {
                console.error("Error en sp_RealizarCompra:", error);
                return res.status(500).json({
                    success: false,
                    message: error.sqlMessage || "Error en la base de datos"
                });
            }
            res.json({
                success: true,
                message: results[0][0].mensaje
            });
        }
    );
});

module.exports = router;
