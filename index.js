const express = require("express");
const cors = require("cors");
const app = express();

// Configuración de CORS para permitir solicitudes de cualquier origen
app.use(cors({
    origin: '*',  // Permite solicitudes desde cualquier origen (ajusta según sea necesario)
    methods: ['GET', 'POST'],  // Métodos permitidos
    allowedHeaders: ['Content-Type', 'Authorization']  // Encabezados permitidos
}));

// Configuración básica
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authRoutes = require('./routes/auth.routes');
app.use('/api/auth', authRoutes);

// Ruta básica
app.get('/', (req, res) => {
    res.json({ status: "API activa", timestamp: new Date() });
});

// Iniciar servidor
app.listen(process.env.PORT || 3300, () => {
    console.log("Servidor corriendo en puerto 3300");
});

module.exports = app;
