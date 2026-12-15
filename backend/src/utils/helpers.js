/** Genera un código de seguimiento único tipo TR-2026-48945 */
function generarCodigoSeguimiento() {
  const anio = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 89999);
  return `TR-${anio}-${random}`;
}

/** Genera una clave de pago simulada tipo 2026-0001234 */
function generarClavePagoSimulada() {
  const anio = new Date().getFullYear();
  const random = Math.floor(1000000 + Math.random() * 8999999);
  return `${anio}-${random}`;
}

/** Calcula fecha límite sumando días hábiles (lunes a viernes) */
function sumarDiasHabiles(fechaInicio, dias) {
  const fecha = new Date(fechaInicio);
  let sumados = 0;
  while (sumados < dias) {
    fecha.setDate(fecha.getDate() + 1);
    const diaSemana = fecha.getDay();
    if (diaSemana !== 0 && diaSemana !== 6) sumados++;
  }
  return fecha;
}

module.exports = { generarCodigoSeguimiento, generarClavePagoSimulada, sumarDiasHabiles };
