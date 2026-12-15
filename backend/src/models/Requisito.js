const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Requisito = sequelize.define('Requisito', {
  id_requisito: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_procedimiento: { type: DataTypes.INTEGER, allowNull: false },
  descripcion: { type: DataTypes.STRING(300), allowNull: false },
  tipo: { type: DataTypes.ENUM('documento', 'pago', 'declaracion'), defaultValue: 'documento' },
  formato_aceptado: { type: DataTypes.STRING(50), defaultValue: 'PDF' },
  obligatorio: { type: DataTypes.BOOLEAN, defaultValue: true },
  orden: { type: DataTypes.SMALLINT, defaultValue: 1 },
}, { tableName: 'requisito' });

module.exports = Requisito;
