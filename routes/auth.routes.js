const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/auth.controller');
const db = require('../config/db');

// 1) Login y verificación de código
router.post('/login', authCtrl.login);
router.post('/verificar', authCtrl.verificarCodigo);

// 2) Recuperación de cuenta
// 2.1 Obtener preguntas de seguridad para el correo
router.get('/recuperar/:correo', authCtrl.obtenerPreguntas);

// 2.2 Validar respuestas a las preguntas de seguridad
router.post('/recuperar', authCtrl.validarPreguntas);

// 2.3 Cambiar la contraseña tras validar las preguntas
router.post('/cambiar', authCtrl.cambiarContrasena);

// 3) Ruta de prueba de conexión
router.get('/probar-conexion', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.send('Conexión a base de datos exitosa ✅');
  } catch (error) {
    res.status(500).send('Fallo la conexión ❌: ' + error.message);
  }
});

module.exports = router;
