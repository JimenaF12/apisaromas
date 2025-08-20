const express = require('express');
const router = express.Router();
const { sql, poolConnect } = require('../config/db');

// POST: /api/cuentas-sinpe
router.post('/', async (req, res) => {
    const { CedulaOrigen, TelefonoDestino, Monto } = req.body;

    try {
        const pool = await poolConnect;

        // Obtener el teléfono del origen desde la cédula
        const personaResult = await pool.request()
            .input('Cedula', sql.VarChar(20), CedulaOrigen)
            .query('SELECT Telefono FROM PersonasTribunal WHERE Cedula = @Cedula');

        if (personaResult.recordset.length === 0) {
            return res.status(404).json({ error: 'El usuario no está registrado en el Tribunal.' });
        }

        const TelefonoOrigen = personaResult.recordset[0].Telefono;

        // Buscar tarjeta asociada al teléfono origen
        const tarjetaOrigen = await pool.request()
            .input('Telefono', sql.VarChar(20), TelefonoOrigen)
           .query('SELECT * FROM Tarjetas WHERE Telefono = @Telefono');


        const tarjeta = tarjetaOrigen.recordset[0];
        if (!tarjeta) {
            return res.status(404).json({ error: 'No se encontró una tarjeta asociada al teléfono del usuario.' });
        }

        if (tarjeta.Saldo < Monto) {
            return res.status(400).json({ error: 'Saldo insuficiente para enviar el SINPE.' });
        }

        // Verificar existencia del número de destino
        const destino = await pool.request()
            .input('Destino', sql.VarChar(20), TelefonoDestino)
            .query('SELECT * FROM Tarjetas WHERE TelefonoPropietario = @Destino');

        if (destino.recordset.length === 0) {
            return res.status(404).json({ error: 'El número de destino no tiene una tarjeta registrada.' });
        }

        // Iniciar transacción
        const trans = new sql.Transaction(pool);
        await trans.begin();

        const req = trans.request();

        // 1. Restar al origen
        await req
            .input('MontoResta', sql.Money, Monto)
            .input('Origen', sql.VarChar(20), TelefonoOrigen)
            .query('UPDATE Tarjetas SET Saldo = Saldo - @MontoResta WHERE TelefonoPropietario = @Origen');

        // 2. Sumar al destino
        await req
            .input('MontoSuma', sql.Money, Monto)
            .input('Destino', sql.VarChar(20), TelefonoDestino)
            .query('UPDATE Tarjetas SET Saldo = Saldo + @MontoSuma WHERE TelefonoPropietario = @Destino');

        // 3. Registrar el pago en PagosRealizados
       await req
            .input('TipoPago', sql.VarChar(20), 'SINPE')
            .input('Tipo', sql.VarChar(20), 'Transferencia') // ✅ NUEVO CAMPO
            .input('Monto', sql.Money, Monto)
            .input('TelefonoOrigen', sql.VarChar(20), TelefonoOrigen)
            .input('TelefonoDestino', sql.VarChar(20), TelefonoDestino)
            .input('CedulaPersona', sql.VarChar(20), CedulaOrigen)
            .query(`
                INSERT INTO PagosRealizados (TipoPago, Tipo, Monto, TelefonoOrigen, TelefonoDestino, CedulaPersona)
                VALUES (@TipoPago, @Tipo, @Monto, @TelefonoOrigen, @TelefonoDestino, @CedulaPersona)
            `);


        await trans.commit();

        res.status(200).json({ mensaje: 'Transferencia SINPE realizada con éxito.' });

    } catch (err) {
        console.error('Error en pago SINPE:', err);
        res.status(500).json({ error: 'Error en el servidor al procesar SINPE.', detalle: err.message });
    }
});

// GET: /api/cuentas-sinpe/:cedula
router.get('/:cedula', async (req, res) => {
    const { cedula } = req.params;

    try {
        const pool = await poolConnect;
        const request = pool.request();
        request.input('cedula', sql.VarChar, cedula);

        const result = await request.query(`
            SELECT 
                NumeroTarjeta,
                CONVERT(VARCHAR(7), FechaVencimiento, 120) AS FechaVencimiento,
                CCV,
                Saldo,
                Telefono,
                CASE 
                    WHEN LEFT(NumeroTarjeta, 1) = '4' THEN 'Visa'
                    WHEN LEFT(NumeroTarjeta, 1) = '5' THEN 'MasterCard'
                    ELSE 'Otro'
                END AS TipoTarjeta
            FROM Tarjetas
            WHERE CedulaDueno = @cedula
        `);

        const tarjetas = result.recordset.map(t => ({
            numeroTarjeta: t.NumeroTarjeta,
            fechaVencimiento: t.FechaVencimiento,
            ccv: t.CCV,
            saldo: t.Saldo,
            telefono: t.Telefono,
            tipoTarjeta: t.TipoTarjeta
        }));

        res.json(tarjetas);
    } catch (err) {
        console.error("Error al obtener cuentas SINPE:", err);
        res.status(500).json({ mensaje: "Error al obtener las cuentas SINPE" });
    }
});


module.exports = router;
