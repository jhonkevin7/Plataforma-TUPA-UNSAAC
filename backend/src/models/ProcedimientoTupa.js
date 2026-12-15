const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ProcedimientoTupa = sequelize.define('ProcedimientoTupa', {
  id_procedimiento: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  codigo: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  nombre: { type: DataTypes.STRING(200), allowNull: false },
  seccion: { type: DataTypes.ENUM('Grados y Titulos', 'Certificados', 'Documentos Varios', 'Tramites Administrativos', 'Publico en General'), allowNull: false },
  rol_solicitante: { type: DataTypes.ENUM('estudiante', 'docente', 'publico', 'todos'), defaultValue: 'todos' },
  costo: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
  plazo_dias: { type: DataTypes.INTEGER, defaultValue: 5 },
  silencio_admin: { type: DataTypes.ENUM('positivo', 'negativo'), defaultValue: 'positivo' },
  vigente: { type: DataTypes.BOOLEAN, defaultValue: true },
  resolucion_ref: { type: DataTypes.STRING(100), defaultValue: 'RR N° CU-520-2024-UNSAAC' },
  id_dep_destino: { type: DataTypes.INTEGER, allowNull: true },
  descripcion: { type: DataTypes.TEXT },
}, { tableName: 'procedimiento_tupa' });

module.exports = ProcedimientoTupa;
