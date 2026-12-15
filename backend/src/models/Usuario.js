const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Usuario = sequelize.define('Usuario', {
  id_usuario: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombres: { type: DataTypes.STRING(100), allowNull: false },
  apellidos: { type: DataTypes.STRING(100), allowNull: false },
  dni: { type: DataTypes.STRING(8), allowNull: true, unique: true },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  telefono: { type: DataTypes.STRING(15) },
  codigo_univ: { type: DataTypes.STRING(20) },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  rol: { type: DataTypes.ENUM('estudiante', 'docente', 'admin', 'superadmin', 'publico'), defaultValue: 'estudiante' },
  sede: { type: DataTypes.ENUM('Cusco', 'Sicuani', 'Canas', 'Espinar', 'Puerto Maldonado', 'Santo Tomas', 'Andahuaylas'), defaultValue: 'Cusco' },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true },
  version_sesion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  id_dependencia: { type: DataTypes.INTEGER, allowNull: true },
}, { tableName: 'usuario' });

module.exports = Usuario;
