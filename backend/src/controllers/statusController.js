exports.getEstadoServicio = (req, res) => {
  const mantenimientoActivo = process.env.MAINTENANCE_ACTIVE === 'true';
  const mensaje = process.env.MAINTENANCE_MESSAGE || (mantenimientoActivo
    ? 'Se está realizando mantenimiento programado del servicio.'
    : 'Todos los servicios de PLADDES están funcionando normalmente.');

  const aviso = process.env.MAINTENANCE_START || process.env.MAINTENANCE_END
    ? {
        inicio: process.env.MAINTENANCE_START || null,
        fin: process.env.MAINTENANCE_END || null,
        mensaje,
      }
    : null;

  res.json({
    servicio: 'PLADDES API',
    estado: mantenimientoActivo ? 'mantenimiento' : 'operativo',
    mantenimiento_programado: mantenimientoActivo,
    mensaje,
    aviso,
    ultima_actualizacion: new Date().toISOString(),
  });
};
