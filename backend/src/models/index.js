const sequelize = require('../config/db');
const Usuario = require('./Usuario');
const Dependencia = require('./Dependencia');
const ProcedimientoTupa = require('./ProcedimientoTupa');
const Requisito = require('./Requisito');
const Tramite = require('./Tramite');
const DocumentoAdjunto = require('./DocumentoAdjunto');
const Pago = require('./Pago');
const HistorialEstado = require('./HistorialEstado');
const Notificacion = require('./Notificacion');

// ── Dependencia (auto-relación jerárquica) ──
Dependencia.hasMany(Dependencia, { foreignKey: 'id_padre', as: 'subdependencias' });
Dependencia.belongsTo(Dependencia, { foreignKey: 'id_padre', as: 'padre' });

// ── Usuario pertenece a Dependencia ──
Usuario.belongsTo(Dependencia, { foreignKey: 'id_dependencia', as: 'dependencia' });
Dependencia.hasMany(Usuario, { foreignKey: 'id_dependencia', as: 'usuarios' });

// ── Procedimiento pertenece a Dependencia destino, tiene Requisitos ──
ProcedimientoTupa.belongsTo(Dependencia, { foreignKey: 'id_dep_destino', as: 'dependenciaDestino' });
ProcedimientoTupa.hasMany(Requisito, { foreignKey: 'id_procedimiento', as: 'requisitos', onDelete: 'CASCADE' });
Requisito.belongsTo(ProcedimientoTupa, { foreignKey: 'id_procedimiento' });

// ── Trámite ──
Tramite.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });
Usuario.hasMany(Tramite, { foreignKey: 'id_usuario', as: 'tramites' });

Tramite.belongsTo(ProcedimientoTupa, { foreignKey: 'id_procedimiento', as: 'procedimiento' });
ProcedimientoTupa.hasMany(Tramite, { foreignKey: 'id_procedimiento', as: 'tramites' });

Tramite.belongsTo(Dependencia, { foreignKey: 'id_dep_actual', as: 'dependenciaActual' });

Tramite.hasMany(DocumentoAdjunto, { foreignKey: 'id_tramite', as: 'documentos', onDelete: 'CASCADE' });
DocumentoAdjunto.belongsTo(Tramite, { foreignKey: 'id_tramite' });
DocumentoAdjunto.belongsTo(Requisito, { foreignKey: 'id_requisito' });

Tramite.hasOne(Pago, { foreignKey: 'id_tramite', as: 'pago', onDelete: 'CASCADE' });
Pago.belongsTo(Tramite, { foreignKey: 'id_tramite' });
Pago.belongsTo(Usuario, { foreignKey: 'verificado_por', as: 'verificador' });

Tramite.hasMany(HistorialEstado, { foreignKey: 'id_tramite', as: 'historial', onDelete: 'CASCADE' });
HistorialEstado.belongsTo(Tramite, { foreignKey: 'id_tramite' });
HistorialEstado.belongsTo(Usuario, { foreignKey: 'id_usuario_admin', as: 'admin' });
HistorialEstado.belongsTo(Dependencia, { foreignKey: 'id_dep_destino', as: 'dependenciaDestino' });

Tramite.hasMany(Notificacion, { foreignKey: 'id_tramite', as: 'notificaciones', onDelete: 'CASCADE' });
Notificacion.belongsTo(Tramite, { foreignKey: 'id_tramite' });
Notificacion.belongsTo(Usuario, { foreignKey: 'id_usuario' });

module.exports = {
  sequelize,
  Usuario,
  Dependencia,
  ProcedimientoTupa,
  Requisito,
  Tramite,
  DocumentoAdjunto,
  Pago,
  HistorialEstado,
  Notificacion,
};
