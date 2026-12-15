const { Op, fn, col, literal } = require('sequelize');
const {
  Tramite, ProcedimientoTupa, Usuario, Dependencia,
  HistorialEstado, Notificacion, Pago, DocumentoAdjunto,
} = require('../models');
const { enviarCorreo, plantillaCambioEstado } = require('../utils/mailer');

/** GET /api/admin/expedientes?estado=&dependencia=&busqueda= */
exports.bandejaExpedientes = async (req, res) => {
  try {
    const { estado, dependencia, busqueda } = req.query;
    const where = { ...req.alcance };
    if (estado) where.estado = estado;
    if (dependencia && req.user.rol === 'superadmin') where.id_dep_actual = dependencia;
    if (busqueda) {
      where[Op.or] = [
        { codigo_seguimiento: { [Op.like]: `%${busqueda}%` } },
        { interesado_nombres: { [Op.like]: `%${busqueda}%` } },
      ];
    }

    const expedientes = await Tramite.findAll({
      where,
      include: [
        { model: ProcedimientoTupa, as: 'procedimiento' },
        { model: Dependencia, as: 'dependenciaActual' },
        { model: Pago, as: 'pago' },
        { model: DocumentoAdjunto, as: 'documentos' },
      ],
      order: [['fecha_registro', 'DESC']],
    });
    res.json(expedientes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al listar la bandeja de expedientes.' });
  }
};

/** GET /api/admin/kpis — tarjetas resumen del panel admin */
exports.kpis = async (req, res) => {
  try {
    const [pendientes, enRevision, aprobadosMes, observados, total] = await Promise.all([
      Tramite.count({ where: { ...req.alcance, estado: 'registrado' } }),
      Tramite.count({ where: { ...req.alcance, estado: 'en_revision' } }),
      Tramite.count({
        where: {
          ...req.alcance,
          estado: { [Op.in]: ['aprobado', 'completado'] },
          updatedAt: { [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        },
      }),
      Tramite.count({ where: { ...req.alcance, estado: 'observado' } }),
      Tramite.count({ where: req.alcance }),
    ]);
    res.json({ pendientes, enRevision, aprobadosMes, observados, total });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al calcular KPIs.' });
  }
};

/** PATCH /api/admin/expedientes/:id/estado  { estado_nuevo, comentario, id_dep_destino } */
exports.cambiarEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado_nuevo, comentario, id_dep_destino } = req.body;

    const validos = ['registrado', 'en_revision', 'observado', 'aprobado', 'completado', 'archivado'];
    if (!validos.includes(estado_nuevo)) {
      return res.status(400).json({ error: 'Estado no válido.' });
    }

    const tramite = await Tramite.findOne({ where: { id_tramite: id, ...req.alcance }, include: [{ model: ProcedimientoTupa, as: 'procedimiento' }] });
    if (!tramite) return res.status(404).json({ error: 'Expediente no encontrado.' });

    const estadoAnterior = tramite.estado;
    tramite.estado = estado_nuevo;
    if (id_dep_destino) {
      const destino = await Dependencia.findByPk(id_dep_destino);
      if (!destino?.activa) return res.status(400).json({ error: 'Selecciona una dependencia activa.' });
      tramite.id_dep_actual = id_dep_destino;
    }
    await tramite.save();

    await HistorialEstado.create({
      id_tramite: tramite.id_tramite,
      id_usuario_admin: req.user.id_usuario,
      estado_anterior: estadoAnterior,
      estado_nuevo,
      comentario: comentario || null,
      id_dep_destino: id_dep_destino || tramite.id_dep_actual,
    });

    // Notificación + correo automático de cambio de estado
    const asunto = `Actualización de tu trámite ${tramite.codigo_seguimiento}`;
    const mensaje = plantillaCambioEstado({
      nombre: tramite.interesado_nombres,
      codigo: tramite.codigo_seguimiento,
      tramite: tramite.procedimiento ? tramite.procedimiento.nombre : tramite.asunto,
      estadoNuevo: estado_nuevo,
      comentario,
    });
    await Notificacion.create({
      id_usuario: tramite.id_usuario,
      id_tramite: tramite.id_tramite,
      asunto,
      mensaje,
      canal: 'email',
    });
    const envio = await enviarCorreo({ to: tramite.interesado_email, subject: asunto, html: mensaje });

    res.json({ mensaje: 'Estado actualizado correctamente.', tramite, correo_preview: envio.previewUrl || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al cambiar el estado del expediente.' });
  }
};

/** PATCH /api/admin/pagos/:id/verificar  { estado_pago } */
exports.verificarPago = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado_pago } = req.body; // 'verificado' | 'invalido'
    if (!['verificado', 'invalido'].includes(estado_pago)) return res.status(400).json({ error: 'Estado de pago inválido.' });
    const pago = await Pago.findOne({
      where: { id_pago: id },
      include: [{ model: Tramite, attributes: [], required: true, where: req.alcance }],
    });
    if (!pago) return res.status(404).json({ error: 'Registro de pago no encontrado.' });

    pago.estado_pago = estado_pago;
    pago.verificado_por = req.user.id_usuario;
    pago.fecha_verificacion = new Date();
    await pago.save();

    res.json({ mensaje: 'Pago actualizado.', pago });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al verificar el pago.' });
  }
};

