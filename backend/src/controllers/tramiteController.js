const {
  sequelize, Tramite, ProcedimientoTupa, DocumentoAdjunto, Pago,
  HistorialEstado, Notificacion, Usuario, Dependencia, Requisito,
} = require('../models');
const { generarCodigoSeguimiento, sumarDiasHabiles } = require('../utils/helpers');
const { enviarCorreo, plantillaRegistro, plantillaCambioEstado } = require('../utils/mailer');
const path = require('path');

/**
 * POST /api/tramites
 * Recibe multipart/form-data con los datos consolidados del wizard (los 4 pasos)
 * y los archivos adjuntos. Funciona tanto para público sin login como para
 * estudiante/docente autenticado (req.user opcional).
 */
const { vincularArchivos } = require('../utils/requisitos');
const { unlink } = require('node:fs/promises');

exports.crear = async (req, res) => {
  let guardado = false;
  try {
    const {
      id_procedimiento, nombres, dni, email, telefono,
      clave_pago, observaciones,
      declaracion_jurada,
    } = req.body;

    const dniNormalizado = String(dni || '').trim();
    const emailNormalizado = String(email || '').trim();
    const telefonoNormalizado = String(telefono || '').trim();

    if (!id_procedimiento || !nombres || !dniNormalizado || !emailNormalizado) {
      return res.status(400).json({ error: 'Faltan datos obligatorios del interesado o del trámite.' });
    }
    if (!/^\d{8}$/.test(dniNormalizado)) {
      return res.status(400).json({ error: 'El DNI debe tener exactamente 8 dígitos.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      return res.status(400).json({ error: 'El correo electrónico ingresado no es válido.' });
    }
    if (!telefonoNormalizado || !/^\d{9}$/.test(telefonoNormalizado)) {
      return res.status(400).json({ error: 'El teléfono debe tener exactamente 9 dígitos.' });
    }
    if (!req.files || !req.files.length) {
      return res.status(400).json({ error: 'Debes adjuntar al menos un documento para registrar el trámite.' });
    }
    if (declaracion_jurada !== 'true' && declaracion_jurada !== true) {
      return res.status(400).json({ error: 'Debe aceptar la declaración jurada para continuar.' });
    }

    const { tramite, codigo_seguimiento, fecha_limite, asuntoCorreo, mensaje } = await sequelize.transaction(async transaction => {
      const procedimiento = await ProcedimientoTupa.findByPk(id_procedimiento, {
        transaction, lock: transaction.LOCK.UPDATE,
        include: [{ model: Requisito, as: 'requisitos' }],
      });
      if (!procedimiento?.vigente) throw Object.assign(new Error('El procedimiento ya no está disponible.'), { status: 404 });
      const tipo_solicitante = req.user?.rol || 'publico';
      if (!['estudiante', 'docente', 'publico'].includes(tipo_solicitante) ||
          !['todos', tipo_solicitante].includes(procedimiento.rol_solicitante)) {
        throw Object.assign(new Error('Inicia sesión con el perfil correspondiente a este procedimiento.'), { status: 403 });
      }
      if (Number(procedimiento.costo) > 0 && !String(clave_pago || '').trim()) {
        throw Object.assign(new Error('La clave de pago es obligatoria para este trámite.'), { status: 400 });
      }

      const error = await vincularArchivos(procedimiento.requisitos, req.files, req.body.requisito_ids);
      if (error) throw Object.assign(new Error(error), { status: 400 });

      const codigo_seguimiento = generarCodigoSeguimiento();
      const fecha_limite = sumarDiasHabiles(new Date(), procedimiento.plazo_dias);

      const tramite = await Tramite.create({
        codigo_seguimiento,
        id_usuario: req.user ? req.user.id_usuario : null,
        id_procedimiento,
        interesado_nombres: nombres,
        interesado_dni: dniNormalizado,
        interesado_email: emailNormalizado,
        interesado_telefono: telefonoNormalizado,
        tipo_solicitante: tipo_solicitante || 'publico',
        asunto: procedimiento.nombre,
        obs_solicitante: observaciones || null,
        estado: 'registrado',
        fecha_limite,
        declaracion_jurada: true,
        id_dep_actual: procedimiento.id_dep_destino,
      }, { transaction });

      // Documentos adjuntos
      if (req.files && req.files.length) {
        for (const file of req.files) {
          await DocumentoAdjunto.create({
            id_tramite: tramite.id_tramite,
            id_requisito: file.id_requisito,
            nombre_archivo: file.originalname,
            ruta_archivo: path.relative(path.join(__dirname, '..', '..'), file.path),
            tipo_mime: file.mimetype.length <= 50 ? file.mimetype : 'application/octet-stream',
            tamanio_bytes: file.size,
          }, { transaction });
        }
      }

      // Pago (si el procedimiento tiene costo)
      if (procedimiento.costo > 0) {
        await Pago.create({
          id_tramite: tramite.id_tramite,
          clave_pago: clave_pago || 'SIN-CLAVE',
          monto: procedimiento.costo,
          estado_pago: clave_pago ? 'pendiente' : 'invalido',
        }, { transaction });
      }

      // Historial inicial
      await HistorialEstado.create({
        id_tramite: tramite.id_tramite,
        estado_anterior: null,
        estado_nuevo: 'registrado',
        comentario: 'Solicitud registrada por el interesado.',
        id_dep_destino: procedimiento.id_dep_destino,
      }, { transaction });

      // Notificación + correo
      const asuntoCorreo = `Solicitud registrada - ${codigo_seguimiento}`;
      const mensaje = plantillaRegistro({
        nombre: nombres, codigo: codigo_seguimiento, tramite: procedimiento.nombre, plazo: procedimiento.plazo_dias,
      });
      await Notificacion.create({
        id_usuario: req.user ? req.user.id_usuario : null,
        id_tramite: tramite.id_tramite,
        asunto: asuntoCorreo,
        mensaje,
        canal: 'email',
      }, { transaction });
      return { tramite, codigo_seguimiento, fecha_limite, asuntoCorreo, mensaje };
    });
    guardado = true;
    const envio = await enviarCorreo({ to: email, subject: asuntoCorreo, html: mensaje });

    res.status(201).json({
      mensaje: 'Solicitud enviada con éxito.',
      codigo_seguimiento,
      fecha_limite,
      id_tramite: tramite.id_tramite,
      correo_enviado: envio.ok === true,
      correo_preview: envio.previewUrl || null,
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Error interno al registrar el trámite.' });
  } finally {
    if (!guardado) {
      await Promise.all((req.files || []).map(f => unlink(f.path).catch(err => console.error('Adjunto pendiente de limpieza', err.code))));
    }
  }
};

/** GET /api/tramites/seguimiento/:codigo — público, sin login */
exports.seguimiento = async (req, res) => {
  try {
    const tramite = await Tramite.findOne({
      where: { codigo_seguimiento: req.params.codigo },
      attributes: ['codigo_seguimiento', 'estado', 'fecha_registro', 'fecha_limite'],
      include: [
        { model: ProcedimientoTupa, as: 'procedimiento', attributes: ['nombre'] },
        { model: Dependencia, as: 'dependenciaActual', attributes: ['nombre'] },
        { model: HistorialEstado, as: 'historial', separate: true,
          order: [['fecha_cambio', 'DESC'], ['id_historial', 'DESC']],
          attributes: ['estado_nuevo', 'fecha_cambio'],
          include: [{ model: Dependencia, as: 'dependenciaDestino', attributes: ['nombre'] }] },
      ],
    });
    if (!tramite) return res.status(404).json({ error: 'No se encontró un trámite con ese código.' });
    res.json({
      codigo_seguimiento: tramite.codigo_seguimiento, estado: tramite.estado,
      fecha_registro: tramite.fecha_registro, fecha_limite: tramite.fecha_limite,
      procedimiento: tramite.procedimiento, dependenciaActual: tramite.dependenciaActual,
      historial: tramite.historial.map(({ estado_nuevo, fecha_cambio, dependenciaDestino }) =>
        ({ estado_nuevo, fecha_cambio, dependenciaDestino })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar el seguimiento.' });
  }
};

/** GET /api/tramites/mis-tramites — requiere sesión */
exports.misTramites = async (req, res) => {
  try {
    const tramites = await Tramite.findAll({
      where: { id_usuario: req.user.id_usuario },
      include: [{ model: ProcedimientoTupa, as: 'procedimiento' }],
      order: [['fecha_registro', 'DESC']],
    });
    res.json(tramites);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al listar tus trámites.' });
  }
};

/** GET /api/tramites/mis-notificaciones — requiere sesión */
exports.misNotificaciones = async (req, res) => {
  try {
    const notificaciones = await Notificacion.findAll({
      where: { id_usuario: req.user.id_usuario },
      include: [{ model: Tramite, include: [{ model: ProcedimientoTupa, as: 'procedimiento' }] }],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    res.json(notificaciones);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al listar notificaciones.' });
  }
};
