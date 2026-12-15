const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const DocumentoAdjunto = sequelize.define('DocumentoAdjunto', {
  id_documento: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_tramite: { type: DataTypes.INTEGER, allowNull: false },
  id_requisito: { type: DataTypes.INTEGER, allowNull: true },
  nombre_archivo: { type: DataTypes.STRING(200), allowNull: false },
  ruta_archivo: { type: DataTypes.STRING(500), allowNull: false },
  tipo_mime: { type: DataTypes.STRING(50) },
  tamanio_bytes: { type: DataTypes.INTEGER },
  fecha_carga: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  validado: { type: DataTypes.BOOLEAN, defaultValue: false },
  obs_validacion: { type: DataTypes.TEXT },
}, { tableName: 'documento_adjunto' });

module.exports = DocumentoAdjunto;
