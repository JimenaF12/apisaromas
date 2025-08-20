// Cargar variables de entorno desde .env
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');

// Importar rutas
const authRoutes = require('./routes/auth.routes');
const registroRoute = require('./routes/registro');
const productosRoute = require('./routes/productos');
const eventosRouter = require('./routes/eventos');
const reservarRouter = require('./routes/reservar'); // Ruta de reservas
const actividadesRouter = require('./routes/actividades');
const ubicacionRoutes = require('./routes/ubicacionRoutes');
const VerUsuariosServicios = require('./routes/VerUsuariosServicios');
const stockRoute = require('./routes/StockServicio');
const ProveedorServicio = require('./routes/ProveedorServicio');
const fechaServicio = require('./routes/fechaServicio');
const tarjetasRoutes = require('./routes/tarjetas');
const cuentasSinpeRoutes = require('./routes/cuentasSinpe');
const bccrRoute = require('./routes/bccrRoute'); // Ruta para tipo de cambio

const app = express();

// Configuración de CORS
const allowedOrigins = [
  'http://localhost:1111',
  'http://localhost:8888',
  'http://localhost:7025',
  'https://localhost:7025'
];

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware para parsear los datos de las peticiones
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuración de sesiones
app.use(session({
  secret: process.env.SESSION_SECRET || 'aromasSecretKey', // Utiliza variable de entorno o valor por defecto
  resave: false,
  saveUninitialized: true,
  cookie: { secure: process.env.NODE_ENV === 'production' } // Cambiar a `true` en producción
}));

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/registro', registroRoute);
app.use('/api/productos', productosRoute);
app.use('/api/eventos', eventosRouter);
app.use('/api/reservar', reservarRouter); // Ruta válida para las reservas
app.use('/api/actividades', actividadesRouter);
app.use('/api/ubicaciones', ubicacionRoutes);
app.use('/api/usuarios', VerUsuariosServicios);
app.use('/api/stock', stockRoute);
app.use('/api/proveedor', ProveedorServicio);
app.use('/api/reservas', fechaServicio);
app.use('/api/tribunal', require('./routes/tribunal'));
app.use('/api/tarjetas', tarjetasRoutes);
app.use('/api/cuentas-sinpe', cuentasSinpeRoutes);
app.use('/api/bccr', bccrRoute); // Ruta para obtener el tipo de cambio

// Configuración del puerto
const PORT = process.env.PORT || 3300;

// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});

