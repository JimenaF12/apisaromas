const axios = require('axios');
const cache = require('memory-cache');

// Cache por 1 hora (3600000 ms)
const CACHE_DURATION = 3600000; 

const obtenerTipoCambio = async (req, res) => {
  try {
    // Verificar si hay datos en caché
    const cachedData = cache.get('tipoCambio');
    if (cachedData) {
      return res.json({
        ...cachedData,
        cached: true
      });
    }

    // Obtener datos de la API
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');
    const tipoCambio = response.data.rates.CRC;
    
    if (!tipoCambio) {
      throw new Error('No se encontró el tipo de cambio CRC');
    }

    const result = {
      success: true,
      tipoCambioCompra: tipoCambio,
      tipoCambioVenta: tipoCambio * 1.03, // Margen del 3%
      fecha: new Date().toISOString(),
      fuente: 'ExchangeRate-API'
    };

    // Almacenar en caché
    cache.put('tipoCambio', result, CACHE_DURATION);

    res.json(result);
  } catch (error) {
    console.error('Error al obtener tipo de cambio:', error);
    
    // Valores por defecto con caché
    const defaultData = {
      success: true,
      tipoCambioCompra: 491,
      tipoCambioVenta: 505,
      fecha: new Date().toISOString(),
      fuente: 'Valor por defecto',
      isDefault: true
    };
    
    cache.put('tipoCambio', defaultData, CACHE_DURATION);
    res.json(defaultData);
  }
};

module.exports = { obtenerTipoCambio };