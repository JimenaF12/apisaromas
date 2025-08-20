// controllers/auth.controller.js

const { sql, poolConnect } = require('../config/db');
const { desencriptar, encriptar } = require('../helpers/encriptadorAES');
const { enviarCodigoVerificacion } = require('../helpers/email');

// --- Bloqueo tras 3 intentos ---
const loginAttempts = {};  
// { [correo]: { count: number, lockUntil: timestamp } }

// POST /api/auth/login
exports.login = async (req, res) => {
  const { correo, clave } = req.body;
  const now = Date.now();

  // Inicializar contador
  if (!loginAttempts[correo]) {
    loginAttempts[correo] = { count: 0, lockUntil: 0 };
  }
  const attempt = loginAttempts[correo];

  // Si está bloqueado
  if (attempt.lockUntil > now) {
    const secsLeft = Math.ceil((attempt.lockUntil - now) / 1000);
    return res.status(429).json({ mensaje: `Demasiados intentos. Intenta de nuevo en ${secsLeft} segundos.` });
  }

  try {
    const pool    = await poolConnect;
    const request = pool.request();
    const result  = await request.query('SELECT * FROM Usuario');
    const usuarios = result.recordset;

    for (const u of usuarios) {
      try {
        const correoDes = desencriptar(u.Correo);
        const claveDes  = desencriptar(u.Contrasena);
        if (correoDes === correo && claveDes === clave) {
          // Éxito: resetear contador
          delete loginAttempts[correo];

          // Generar y enviar código
          const codigo = Math.floor(100000 + Math.random() * 900000).toString();
          const enviado = await enviarCodigoVerificacion(correo, u.Nombre, codigo);
          if (!enviado) {
            return res.status(500).json({ mensaje: "No se pudo enviar el correo" });
          }

          // Guardar en sesión sólo para 2FA
          req.session.codigoVerificacion = codigo;
          req.session.correoVerificacion  = correo;

          return res.json({ mensaje: "Código enviado", requiereCodigo: true });
        }
      } catch {
        // sigue
      }
    }

    // Falló login: incrementar contador
    attempt.count++;
    if (attempt.count >= 3) {
      attempt.lockUntil = now + 60 * 1000;
      attempt.count     = 0;
      return res.status(429).json({ mensaje: "Has fallado 3 veces. Tu cuenta está bloqueada por 1 minuto." });
    } else {
      const left = 3 - attempt.count;
      return res.status(401).json({ mensaje: `Correo o clave incorrectos. Te quedan ${left} intentos.` });
    }

  } catch (err) {
    console.error("Error de conexión a SQL Server:", err);
    return res.status(500).json({ mensaje: "Error al conectar con SQL Server", error: err.message });
  }
};

// POST /api/auth/verificar
exports.verificarCodigo = async (req, res) => {
  const { correo, codigoIngresado } = req.body;
  if (!correo || !codigoIngresado) {
    return res.status(400).json({ mensaje: 'Faltan datos para verificación.' });
  }
  if (!req.session?.codigoVerificacion || !req.session?.correoVerificacion) {
    return res.status(400).json({ mensaje: 'No hay código generado. Inicia sesión primero.' });
  }
  if (req.session.correoVerificacion !== correo) {
    return res.status(403).json({ mensaje: 'Correo no coincide con la sesión activa.' });
  }
  if (req.session.codigoVerificacion !== codigoIngresado) {
    return res.status(401).json({ mensaje: 'Código incorrecto.' });
  }

  try {
    const pool    = await poolConnect;
    const request = pool.request();
    const result  = await request.query('SELECT * FROM Usuario');
    const usuarios = result.recordset;

    for (const u of usuarios) {
      try {
        if (desencriptar(u.Correo) === correo) {
          const usuario = {
            identificacion: u.Identificacion,
            nombre: u.Nombre,
            correo,
            rol: u.Rol
          };

          // Limpia 2FA de la sesión
          delete req.session.codigoVerificacion;
          delete req.session.correoVerificacion;
          // Guarda usuario logueado
          req.session.usuarioLogueado = usuario;

          return res.json({ mensaje: 'Código correcto. Usuario autenticado.', usuario });
        }
      } catch {
        // sigue
      }
    }

    return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
  } catch (err) {
    console.error("Error al verificar usuario:", err);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// GET /api/auth/recuperar/:correo
exports.obtenerPreguntas = async (req, res) => {
  const correo = req.params.correo;
  if (!correo) {
    return res.status(400).json({ mensaje: 'Falta el correo.' });
  }

  try {
    const pool    = await poolConnect;
    const request = pool.request()
      .input('Correo', sql.NVarChar(100), encriptar(correo));
    const result  = await request.query('EXEC ObtenerPreguntasUsuario @Correo');

    // Desencriptar las preguntas
    const preguntas = result.recordset.map(r => {
      try { return desencriptar(r.Pregunta); }
      catch { return r.Pregunta; }
    });

    return res.json({ preguntas });
  } catch (err) {
    console.error("Error al obtener preguntas:", err);
    return res.status(500).json({ mensaje: 'Error al obtener preguntas', error: err.message });
  }
};

// controllers/auth.controller.js

// POST /api/auth/recuperar
exports.validarPreguntas = async (req, res) => {
  const respuestas = req.body.respuestas;
  if (!Array.isArray(respuestas) || respuestas.length !== 3) {
    return res.status(400).json({ mensaje: 'Se requieren 3 respuestas.' });
  }

  // Encriptar cada respuesta
  let r1, r2, r3;
  try {
    [r1, r2, r3] = respuestas.map(encriptar);
  } catch (err) {
    return res.status(500).json({ mensaje: 'Error al encriptar respuestas.', error: err.message });
  }

  try {
    const pool    = await poolConnect;
    const request = pool.request()
      .input('Respuesta1', sql.NVarChar(100), r1)
      .input('Respuesta2', sql.NVarChar(100), r2)
      .input('Respuesta3', sql.NVarChar(100), r3);

    // Ejecuta el SP que devuelve el Correo encriptado
    const result = await request.execute('ValidarPreguntasPorRespuestas');

    if (!result.recordset.length) {
      return res.status(401).json({ mensaje: 'Respuestas incorrectas.' });
    }

    // Obtenemos el correo encriptado y lo desencriptamos
    const correoEnc = result.recordset[0].Correo;
    let correo;
    try {
      correo = desencriptar(correoEnc);
    } catch {
      return res.status(500).json({ mensaje: 'Error al desencriptar el correo.' });
    }

    // (Opcional) guardamos en sesión para el siguiente paso de cambio
    req.session.correoRecuperar = correo;

    return res.json({
      mensaje: 'Preguntas validadas. Puedes cambiar tu contraseña.',
      correo
    });
  } catch (err) {
    console.error("Error en validarPreguntas:", err);
    return res.status(500).json({ mensaje: 'Error en validación', error: err.message });
  }
};


// POST /api/auth/cambiar
exports.cambiarContrasena = async (req, res) => {
  const { correo, nuevaClave } = req.body;
  if (!correo || !nuevaClave) {
    return res.status(400).json({ mensaje: 'Faltan datos.' });
  }

  try {
    const pool    = await poolConnect;
    const request = pool.request()
      .input('Correo',    sql.VarChar(255), encriptar(correo))
      .input('NuevaClave', sql.VarChar(255), encriptar(nuevaClave));

    await request.query('EXEC CambiarContrasena @Correo, @NuevaClave');
    return res.json({ mensaje: 'Contraseña actualizada con éxito.' });
  } catch (err) {
    console.error("Error al cambiar contraseña:", err);
    return res.status(500).json({ mensaje: 'Error al cambiar la contraseña', error: err.message });
  }
};
