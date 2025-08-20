// routes/ProveedorServicio.js
const express = require('express');
const router = express.Router();

// Endpoint para obtener el catálogo de productos para cafetería
router.get('/catalogo', (req, res) => {
    const catalogo = [
        { id: 'CAF001', producto: 'Café Arábica', descripcion: 'Café premium de grano Arábica', precio: 1500, stock: 100 },
        { id: 'CAF002', producto: 'Café Robusta', descripcion: 'Café de grano Robusta, más fuerte', precio: 1200, stock: 50 },
        { id: 'TZA001', producto: 'Taza de cerámica', descripcion: 'Taza de cerámica blanca para café', precio: 500, stock: 200 },
        { id: 'MAS001', producto: 'Máquina de café Espresso', descripcion: 'Máquina de café profesional Espresso', precio: 15000, stock: 10 },
        { id: 'MAS002', producto: 'Molino de café', descripcion: 'Molino manual para moler granos de café', precio: 2000, stock: 30 },
        { id: 'PAK001', producto: 'Paquete de azúcar', descripcion: 'Paquete de azúcar moreno de 500g', precio: 300, stock: 150 }
    ];

    res.json(catalogo);
});

module.exports = router;  // Exporta el router para usarlo en server.js
