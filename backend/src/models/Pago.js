const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Pago = sequelize.define('Pago', {
  id_pago: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  id_tramite: { type: DataTypes.INTEGER, allowNull: false },
  clave_pago: { type: DataTypes.STRING(20), allowNull: false },
  monto: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
  fecha_pago: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  estado_pago: { type: DataTypes.ENUM('pendiente', 'verificado', 'invalido'), defaultValue: 'pendiente' },
  voucher_ruta: { type: DataTypes.STRING(500) },
  verificado_por: { type: DataTypes.INTEGER, allowNull: true },
  fecha_verificacion: { type: DataTypes.DATE, allowNull: true },
}, { tableName: 'pago' });

module.exports = Pago;
