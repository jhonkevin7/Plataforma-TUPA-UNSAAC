const bcrypt = require('bcryptjs');
const { sequelize, Usuario, ...otros } = require('../models');
const crearCatalogo = require('./catalogo');

module.exports = async function inicializar(env) {
  return sequelize.transaction(async transaction => {
    const admins = await Usuario.findAll({
      where: { activo: true, rol: ['admin', 'superadmin'] }, transaction
    });
    for (const admin of admins) {
      if (await bcrypt.compare('12345678', admin.password_hash)) {
        throw new Error('Hay administradores con la contraseña de demostración.');
      }
    }
    if (admins.some(u => u.rol === 'superadmin')) return;
    for (const modelo of [Usuario, ...Object.values(otros)]) {
      if (await modelo.findOne({ transaction })) {
        throw new Error('Base con datos sin superadmin activo. Revisa la conexión y los usuarios.');
      }
    }
    const email = (env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
    const password = env.INITIAL_ADMIN_PASSWORD || '';
    if (!/^[^@\s]+@unsaac\.edu\.pe$/.test(email) || password.trim().length < 12 || Buffer.byteLength(password) > 72) {
      throw new Error('Configura INITIAL_ADMIN_EMAIL e INITIAL_ADMIN_PASSWORD para la base vacía.');
    }
    await crearCatalogo(transaction);
    await Usuario.create({
      nombres: 'Administrador', apellidos: 'PLADDES', email, rol: 'superadmin',
      password_hash: await bcrypt.hash(password, 12)
    }, { transaction });
  });
};
