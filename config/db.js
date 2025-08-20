const sql = require('mssql');
require('dotenv').config(); // Asegúrate de tener las variables de entorno cargadas desde .env

// Configuración de la base de datos usando las variables de entorno
const config = {
    user: process.env.DB_USER,               // Usuario de la base de datos (del .env)
    password: process.env.DB_PASSWORD,       // Contraseña de la base de datos (del .env)
    server: process.env.DB_SERVER,           // Servidor de base de datos (del .env)
    database: process.env.DB_DATABASE,       // Nombre de la base de datos (del .env)
    options: {
        encrypt: true,                       // Necesario si usas una conexión cifrada
        trustServerCertificate: true         // Establece si se permite confiar en el certificado del servidor
    }
};

// Conexión global reutilizable (se mantiene una sola conexión abierta)
let pool = null;

const poolConnect = async () => {
    try {
        // Solo abre una nueva conexión si no existe una activa
        if (!pool) {
            pool = await sql.connect(config);
            console.log('Conexión exitosa a la base de datos');
        }
        return pool;
    } catch (error) {
        console.error('Error al conectar con la base de datos:', error);
        throw new Error('No se pudo conectar a la base de datos');
    }
};

// Cerrar la conexión si es necesario (opcional)
const closeConnection = async () => {
    if (pool) {
        await pool.close();
        pool = null;
        console.log('Conexión cerrada');
    }
};

module.exports = {
    sql,
    config,
    poolConnect,  // Método para obtener la conexión
    closeConnection  // Método opcional para cerrar la conexión
};
