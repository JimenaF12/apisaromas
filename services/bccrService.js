const soap = require('soap');

const url = 'https://gee.bccr.fi.cr/IndicadoresEconomicos/WebServices/wsIndicadoresEconomicos.asmx?WSDL';

function getTodayCRDate() {
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2, '0');
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const yyyy = hoy.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

async function obtenerTipoCambio(indicador, token) {
  const args = {
    tcIndicador: indicador,
    tcFechaInicio: getTodayCRDate(),
    tcFechaFinal: getTodayCRDate(),
    tcNombre: token,
    tnSubNiveles: "N"
  };

  const client = await soap.createClientAsync(url);
  const [result] = await client.ObtenerIndicadoresEconomicosXMLAsync(args);
  return result.ObtenerIndicadoresEconomicosXMLResult;
}

module.exports = { obtenerTipoCambio };
