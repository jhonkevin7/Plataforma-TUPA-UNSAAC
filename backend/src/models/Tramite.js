const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Tramite = sequelize.define('Tramite', {
  id_tramite: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  codigo_seguimiento: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  id_usuario: { type: DataTypes.INTEGER, allowNull: true },
  id_procedimiento: { type: DataTypes.INTEGER, allowNull: false },
  interesado_nombres: { type: DataTypes.STRING(200), allowNull: false },
  interesado_dni: { type: DataTypes.STRING(8), allowNull: false },
  interesado_email: { type: DataTypes.STRING(150), allowNull: false },
  interesado_telefono: { type: DataTypes.STRING(15) },
  tipo_solicitante: { type: DataTypes.ENUM('estudiante', 'docente', 'publico'), defaultValue: 'publico' },
  asunto: { type: DataTypes.STRING(300) },
  obs_solicitante: { type: DataTypes.TEXT },
  estado: {
    type: DataTypes.ENUM('registrado', 'en_revision', 'observado', 'aprobado', 'completado', 'archivado'),
    defaultValue: 'registrado',
  },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  fecha_limite: { type: DataTypes.DATEONLY, allowNull: true },
  declaracion_jurada: { type: DataTypes.BOOLEAN, defaultValue: false },
  id_dep_actual: { type: DataTypes.INTEGER, allowNull: true },
}, { tableName: 'tramite' });

module.exports = Tramite;
