const sql = require('mssql');

const config = {
    user: 'Jimena',
    password: 'jimena123',
    server: 'tiusr11pl.cuc-carrera-ti.ac.cr',
    database: 'AromasdeCafe',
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
    poolConnect // <-- AÑADIR ESTO
};