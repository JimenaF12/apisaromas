const express = require('express');
const router = express.Router();
const { connection } = require('../server.js');
const { poolAgrovital, poolBanco } = require('../config/db.js');

// Endpoint para el procedimiento almacenado de SEXA
router.post('/sexa', (req, res) => {
  const { cedUsuario, nombUsuario, apeUsuarios, telUsuario, correoUsuario, passUsuario } = req.body;

  connection.query(
    'CALL sp_InsertarUsuario(?, ?, ?, ?, ?, ?)',
    [cedUsuario, nombUsuario, apeUsuarios, telUsuario, correoUsuario, passUsuario],
    (error, results) => {
      if (error) {
        console.error("Error en la base de datos:", error);
        return res.status(500).json({
          success: false,
          error: error.sqlMessage || "Error en base de datos"
        });
      }
      res.json({
        success: true,
        data: results[0][0] // Asegúrate de que results[0][0] contenga numCuenta
      });
    }
  );
});


module.exports = router;