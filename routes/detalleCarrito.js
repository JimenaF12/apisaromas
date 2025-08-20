const express = require('express');
const router = express.Router();
const { conexion } = require('../configdb'); // Asegúrate de exportar la conexión o pool correctamente

router.post('/', (req, res) => {
  // Se espera recibir en el body un JSON con:
  // { idUsuario: <number>, productos: [{ id_producto, cantidad, precio }, ...] }
  const { idUsuario, productos } = req.body;

  if (!idUsuario || !Array.isArray(productos)) {
    return res.status(400).json({
      success: false,
      message: 'Se requiere idUsuario y un arreglo de productos'
    });
  }

  // Calcular el total de la compra
  let total = 0;
  productos.forEach(prod => {
    const cantidad = prod.cantidad || 1;
    total += prod.precio * cantidad;
  });

  // Insertar el carrito en la tabla 'carrito'
  const sqlCarrito = `
    INSERT INTO carrito (id_usuario, total, fecha_creacion)
    VALUES (?, ?, NOW())
  `;
  conexion.query(sqlCarrito, [idUsuario, total], (error, resultado) => {
    if (error) {
      console.error('Error al crear carrito:', error);
      return res.status(500).json({
        success: false,
        message: error.sqlMessage || 'Error al crear el carrito'
      });
    }

    let pendientes = productos.length;
    // Si no hay productos, redirige inmediatamente
    if (pendientes === 0) {
      const urlRedireccion = `/recuperarCarrito?id_usuario=${idUsuario}&total=${total.toFixed(2)}`;
      return res.status(200).send(urlRedireccion);
    }

    // Llamar al procedimiento almacenado para cada producto
    productos.forEach(prod => {
      const cantidad = prod.cantidad || 1;
      const sqlDetalle = `
        CALL sp_InsertarDetalleCarrito(?, ?, ?)
      `;
      conexion.query(sqlDetalle, [prod.id_producto, cantidad, prod.precio], (errDetalle) => {
        if (errDetalle) {
          console.error('Error al insertar detalle:', errDetalle);
          // Aquí podrías decidir abortar la operación o continuar con los demás productos
        }
        pendientes--;
        if (pendientes === 0) {
          const urlRedireccion = `/recuperarCarrito?id_usuario=${idUsuario}&total=${total.toFixed(2)}`;
          return res.status(200).send(urlRedireccion);
        }
      });
    });
  });
});

module.exports = router;
