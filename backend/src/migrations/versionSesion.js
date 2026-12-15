const { DataTypes } = require('sequelize');

module.exports = async function versionSesion(sequelize) {
  const qi = sequelize.getQueryInterface();
  const columnas = await qi.describeTable('usuario');
  if (!columnas.version_sesion) {
    await qi.addColumn('usuario', 'version_sesion', {
      type: DataTypes.INTEGER, allowNull: false, defaultValue: 0,
    });
  }
};
