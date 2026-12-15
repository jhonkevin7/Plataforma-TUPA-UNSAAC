const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Dependencia = sequelize.define('Dependencia', {
  id_dependencia: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING(150), allowNull: false },
  descripcion: { type: DataTypes.TEXT },
  tipo: { type: DataTypes.ENUM('facultad', 'oficina', 'escuela', 'vicerrectorado'), defaultValue: 'oficina' },
  id_padre: { type: DataTypes.INTEGER, allowNull: true },
  activa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: 'dependencia' });

module.exports = Dependencia;
