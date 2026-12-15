const { DataTypes } = require('sequelize');

module.exports = async function dependenciaActiva(sequelize) {
  const qi = sequelize.getQueryInterface();
  const columnas = await qi.describeTable('dependencia');
  if (!columnas.activa) {
    await qi.addColumn('dependencia', 'activa', {
      type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true,
    });
  }
};
