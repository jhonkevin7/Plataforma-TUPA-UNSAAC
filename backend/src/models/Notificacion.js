const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Notificacion = sequelize.define('Notificacion', {
  id_notificacion: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_usuario: { type: DataTypes.INTEGER, allowNull: true },
  id_tramite: { type: DataTypes.INTEGER, allowNull: true },
  asunto: { type: DataTypes.STRING(200) },
  mensaje: { type: DataTypes.TEXT },
  canal: { type: DataTypes.ENUM('email', 'sistema'), defaultValue: 'email' },
  leida: { type: DataTypes.BOOLEAN, defaultValue: false },
  enviada: { type: DataTypes.BOOLEAN, defaultValue: false },
  fecha_envio: { type: DataTypes.DATE, allowNull: true },
}, { tableName: 'notificacion' });

module.exports = Notificacion;
