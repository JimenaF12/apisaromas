const express = require('express');
const router = express.Router();
const { sql, poolConnect } = require('../config/db');

/* ========================
   POST: /api/tarjetas  (pago con tarjeta)
   ======================== */
router.post('/', async (req, res) => {
  try {
    const { NumeroTarjeta, FechaVencimiento, CCV, Monto } = req.body;

    if (!NumeroTarjeta || !FechaVencimiento || !CCV || !Monto) {
      return res.status(400).json({ error: 'Faltan datos de tarjeta.' });
    }

    const pool = await poolConnect;

    // Buscar tarjeta
    const result = await pool.request()
      .input('Numero', sql.VarChar(16), NumeroTarjeta)
      .query('SELECT * FROM Tarjetas WHERE NumeroTarjeta = @Numero');

    const tarjeta = result.recordset[0];
    if (!tarjeta) {
      return res.status(400).json({ error: 'Tarjeta no válida o datos incorrectos.' });
    }

    if (tarjeta.Saldo < Monto) {
      return res.status(400).json({ error: 'Saldo insuficiente en la tarjeta.' });
    }

    // Actualizar saldo
    await pool.request()
      .input('NumeroTarjeta', sql.VarChar(16), NumeroTarjeta)
      .input('NuevoSaldo', sql.Money, tarjeta.Saldo - Monto)
      .query('UPDATE Tarjetas SET Saldo = @NuevoSaldo WHERE NumeroTarjeta = @NumeroTarjeta');

    // Insertar en pagos realizados
    await pool.request()
      .input('NumeroTarjeta', sql.VarChar(16), NumeroTarjeta)
      .input('FechaVencimiento', sql.VarChar(10), FechaVencimiento)
      .input('CCV', sql.VarChar(4), CCV)
      .input('Monto', sql.Money, Monto)
      .input('Tipo', sql.VarChar(20), 'Tarjeta')
      .input('CedulaPersona', sql.VarChar(20), tarjeta.CedulaDueno)
      .query(`
        INSERT INTO PagosRealizados
          (Tipo, Monto, NumeroTarjeta, FechaVencimiento, CCV, CedulaPersona)
        VALUES
          (@Tipo, @Monto, @NumeroTarjeta, @FechaVencimiento, @CCV, @CedulaPersona)
      `);

    return res.status(200).json({ mensaje: 'Pago con tarjeta exitoso.' });
  } catch (err) {
    console.error('Error en pago con tarjeta:', err);
    return res.status(500).json({ error: 'Error en el servidor.', detalle: err.message });
  }
});

/* ========================
   GET: /api/tarjetas/:cedula  (listar tarjetas por cédula)
   ======================== */
router.get('/:cedula', async (req, res) => {
  const cedula = req.params.cedula;

  try {
    const pool = await poolConnect;
    const request = pool.request();
    request.input('cedula', sql.VarChar(20), cedula);

    const result = await request.query(`
      SELECT 
        t.NumeroTarjeta, 
        CONVERT(VARCHAR(7), t.FechaVencimiento, 120) AS FechaVencimiento,
        t.CCV,
        t.Saldo,
        t.Telefono,
        t.TelefonoPropietario,
        ISNULL(p.Nombre + ' ' + p.Apellido, 'NOMBRE DEL TITULAR') AS NombrePropietario,
        CASE 
          WHEN LEFT(t.NumeroTarjeta, 1) = '4' THEN 'Visa'
          WHEN LEFT(t.NumeroTarjeta, 1) = '5' THEN 'MasterCard'
          ELSE 'Otra'
        END AS TipoTarjeta
      FROM Tarjetas t
      LEFT JOIN PersonasTribunal p ON t.CedulaDueno = p.Cedula
      WHERE t.CedulaDueno = @cedula
    `);

    const tarjetas = result.recordset.map(t => ({
      numeroTarjeta: t.NumeroTarjeta,
      fechaVencimiento: t.FechaVencimiento,
      ccv: t.CCV,
      saldo: t.Saldo,
      telefono: t.Telefono,
      telefonoPropietario: t.TelefonoPropietario,
      tipoTarjeta: t.TipoTarjeta,
      nombrePropietario: t.NombrePropietario
    }));

    res.json(tarjetas);
  } catch (error) {
    console.error('Error al obtener tarjetas:', error);
    res.status(500).json({ error: 'Error al obtener tarjetas.' });
  }
});

/* ========================
   POST: /api/tarjetas/crear  (crear tarjeta al registrarse)
   ======================== */
router.post('/crear', async (req, res) => {
  try {
    // Aceptar camelCase y PascalCase desde el cliente
    let NumeroTarjeta    = req.body.NumeroTarjeta    ?? req.body.numeroTarjeta;
    let FechaVencimiento = req.body.FechaVencimiento ?? req.body.fechaVencimiento;
    let CCV              = req.body.CCV              ?? req.body.ccv;
    const Saldo          = 20000; // 🔒 siempre 20,000.00 para nuevas tarjetas
    let CedulaDueno      = req.body.CedulaDueno      ?? req.body.cedulaDueno;

    console.log('Normalizado /crear =>', { NumeroTarjeta, FechaVencimiento, CCV, Saldo, CedulaDueno });

    // Validaciones básicas
    if (!CedulaDueno) return res.status(400).json({ error: 'CedulaDueno es requerida.' });
    if (!NumeroTarjeta || !FechaVencimiento || !CCV)
      return res.status(400).json({ error: 'Faltan datos obligatorios de la tarjeta.' });

    // Normalizar FechaVencimiento a 'YYYY-MM-01' si viene 'YYYY-MM'
    if (/^\d{4}-\d{2}$/.test(FechaVencimiento)) {
      FechaVencimiento = `${FechaVencimiento}-01`;
    }
    const fechaValida = new Date(FechaVencimiento);
    if (isNaN(fechaValida.getTime())) {
      return res.status(400).json({ error: 'FechaVencimiento inválida. Use formato YYYY-MM o YYYY-MM-DD.' });
    }

    // Normalizaciones
    NumeroTarjeta = String(NumeroTarjeta).replace(/\s+/g, '');
    CCV = String(CCV);

    if (!/^\d{16}$/.test(NumeroTarjeta))
      return res.status(400).json({ error: 'NumeroTarjeta debe tener 16 dígitos.' });
    if (!/^\d{3,4}$/.test(CCV))
      return res.status(400).json({ error: 'CCV debe tener 3 o 4 dígitos.' });

    const pool = await poolConnect;

    // 1) Validar cédula en PersonasTribunal y traer teléfono del propietario
    const persona = await pool.request()
      .input('Cedula', sql.VarChar(20), CedulaDueno)
      .query('SELECT Telefono FROM PersonasTribunal WHERE Cedula = @Cedula');

    if (persona.recordset.length === 0) {
      return res.status(400).json({ error: 'La cédula no existe en PersonasTribunal.' });
    }

    const telefonoPropietario = persona.recordset[0].Telefono || null;

    // 2) Evitar duplicado de número de tarjeta
    const existeTarjeta = await pool.request()
      .input('Numero', sql.VarChar(16), NumeroTarjeta)
      .query('SELECT 1 AS Existe FROM Tarjetas WHERE NumeroTarjeta = @Numero');

    if (existeTarjeta.recordset.length > 0) {
      return res.status(409).json({ error: 'El número de tarjeta ya existe.' });
    }

    // 3) Insertar tarjeta usando el teléfono del propietario en ambos campos
    await pool.request()
      .input('NumeroTarjeta', sql.VarChar(16), NumeroTarjeta)
      .input('FechaVencimiento', sql.Date, fechaValida)
      .input('CCV', sql.VarChar(4), CCV)
      .input('Saldo', sql.Money, Saldo) // ✅ siempre 20000.00
      .input('CedulaDueno', sql.VarChar(20), CedulaDueno)
      .input('Telefono', sql.VarChar(20), telefonoPropietario)
      .input('TelefonoPropietario', sql.VarChar(20), telefonoPropietario)
      .query(`
        INSERT INTO Tarjetas 
          (NumeroTarjeta, FechaVencimiento, CCV, Saldo, CedulaDueno, Telefono, TelefonoPropietario)
        VALUES 
          (@NumeroTarjeta, @FechaVencimiento, @CCV, @Saldo, @CedulaDueno, @Telefono, @TelefonoPropietario)
      `);

    return res.status(201).json({
      mensaje: 'Tarjeta creada exitosamente.',
      tarjeta: {
        NumeroTarjeta,
        FechaVencimiento: FechaVencimiento.slice(0, 10),
        CCV,
        Saldo,
        CedulaDueno,
        Telefono: telefonoPropietario,
        TelefonoPropietario: telefonoPropietario
      }
    });

  } catch (err) {
    console.error('Error al crear tarjeta:', err);
    return res.status(500).json({ error: 'Error al crear tarjeta.', detalle: err.message });
  }
});

module.exports = router;
