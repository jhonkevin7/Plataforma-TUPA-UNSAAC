const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const HistorialEstado = sequelize.define('HistorialEstado', {
  id_historial: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_tramite: { type: DataTypes.INTEGER, allowNull: false },
  id_usuario_admin: { type: DataTypes.INTEGER, allowNull: true },
  estado_anterior: { type: DataTypes.STRING(30) },
  estado_nuevo: { type: DataTypes.STRING(30), allowNull: false },
  comentario: { type: DataTypes.TEXT },
  id_dep_destino: { type: DataTypes.INTEGER, allowNull: true },
  fecha_cambio: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'historial_estado' });

module.exports = HistorialEstado;
