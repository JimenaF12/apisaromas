const express = require('express');
const router = express.Router();
const { sql, config } = require('../config/db');
const { encriptar } = require('../helpers/encriptadorAES');

router.post('/', async (req, res) => {
    console.log('BODY REGISTRO:', req.body);

    const {
        identificacion, nombre, apellido, telefono, correo, edad, clave,
        respuesta1, respuesta2, respuesta3,
        pais, provincia, canton, distrito
    } = req.body;

    try {
        const pool = await sql.connect(config);
        const transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = transaction.request();

        // Encriptar datos sensibles
        const telefonoEnc = encriptar(telefono);
        const correoEnc = encriptar(correo);
        const claveEnc = encriptar(clave);
        const respuestas = [
            encriptar(respuesta1),
            encriptar(respuesta2),
            encriptar(respuesta3)
        ];
        const preguntas = [
            'Digite su año de nacimiento',
            'Digite su edad',
            'Ciudad donde vive actualmente'
        ];

        // Obtener nombre de cada ubicación si existe
        const obtenerNombreUbicacion = async (id) => {
            if (!id) return '';
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT nombre FROM Ubicacion WHERE id_ubicacion = @id');
            return result.recordset[0]?.nombre || '';
        };

        const partesDireccion = [
            await obtenerNombreUbicacion(pais),
            await obtenerNombreUbicacion(provincia),
            await obtenerNombreUbicacion(canton),
            await obtenerNombreUbicacion(distrito)
        ].filter(Boolean);
        const direccion = partesDireccion.join(', ');

        // 👇 Verificar si la persona ya está en PersonasTribunal
        const checkTribunal = await pool.request()
            .input('cedula', sql.VarChar(20), identificacion)
            .query('SELECT * FROM PersonasTribunal WHERE Cedula = @cedula');

        if (checkTribunal.recordset.length === 0) {
            await request
                .input('Cedula', sql.VarChar(20), identificacion)
                .input('NombrePT', sql.NVarChar(50), nombre)
                .input('ApellidoPT', sql.NVarChar(50), apellido)
                .input('TelefonoPT', sql.VarChar(20), telefono)
                .input('EdadPT', sql.Int, edad)
                .query(`
                    INSERT INTO PersonasTribunal (Cedula, Nombre, Apellido, Telefono, Edad)
                    VALUES (@Cedula, @NombrePT, @ApellidoPT, @TelefonoPT, @EdadPT)
                `);
        }

        // 👇 Insertar en Usuario
        await request
            .input('Identificacion', sql.VarChar(20), identificacion)
            .input('Nombre', sql.VarChar(50), nombre)
            .input('Apellido', sql.VarChar(50), apellido)
            .input('Telefono', sql.VarChar(255), telefonoEnc)
            .input('Correo', sql.VarChar(255), correoEnc)
            .input('Edad', sql.Int, edad)
            .input('Contrasena', sql.VarChar(255), claveEnc)
            .input('Direccion', sql.VarChar(255), direccion)
            .query(`
                INSERT INTO Usuario (Identificacion, Nombre, Apellido, Telefono, Correo, Edad, Contrasena, Direccion)
                VALUES (@Identificacion, @Nombre, @Apellido, @Telefono, @Correo, @Edad, @Contrasena, @Direccion)
            `);

        // 👇 Insertar en Auditorias
        await request
            .input('CorreoAuditoria', sql.VarChar(255), correoEnc)
            .query(`
                INSERT INTO Auditorias (Correo, Fecha, Operacion)
                VALUES (@CorreoAuditoria, GETDATE(), 'REGISTRO DE USUARIO')
            `);

        // 👇 Insertar preguntas de seguridad
        for (let i = 0; i < 3; i++) {
            await transaction.request()
                .input('CorreoPS', sql.VarChar(255), correoEnc)
                .input('Pregunta', sql.VarChar(255), preguntas[i])
                .input('Respuesta', sql.VarChar(255), respuestas[i])
                .query(`
                    INSERT INTO PreguntasSeguridad (Correo, Pregunta, Respuesta)
                    VALUES (@CorreoPS, @Pregunta, @Respuesta)
                `);
        }

        await transaction.commit();
        res.status(200).json({ mensaje: 'Usuario registrado correctamente' });

    } catch (err) {
        console.error('Error en la conexión o consulta:', err);
        res.status(500).json({ error: 'Error general en el servidor.' });
    }
});

module.exports = router;
