const sql = require('mssql');

const config = {
    user: process.env.DB_USER, // Usando variable de entorno para mayor seguridad
    password: process.env.DB_PASSWORD, // Usando variable de entorno para mayor seguridad
    server: process.env.DB_SERVER, // Usando variable de entorno para mayor seguridad
    database: process.env.DB_DATABASE, // Usando variable de entorno para mayor seguridad
    options: {
        encrypt: true,
        trustServerCertificate: true
    }
};

// conexión global reutilizable
const poolConnect = sql.connect(config);

module.exports = {
    sql,
    config,
    poolConnect
};
