const bcrypt = require('bcryptjs');
const { sequelize, Usuario, Dependencia } = require('../models');

const campos = ['id_usuario', 'nombres', 'apellidos', 'dni', 'email', 'telefono',
  'codigo_univ', 'rol', 'sede', 'activo', 'id_dependencia'];

function exigir(ok, mensaje, status = 400) {
  if (!ok) throw Object.assign(new Error(mensaje), { status });
}

function texto(valor, limite, nombre, obligatorio = false) {
  if (valor == null && !obligatorio) return null;
  exigir(typeof valor === 'string' && valor.trim().length <= limite && (!obligatorio || valor.trim()),
    'Revisa el campo ' + nombre + '.');
  return valor.trim() || null;
}

async function hash(password) {
  exigir(typeof password === 'string' && password.trim().length >= 10 && Buffer.byteLength(password) <= 72,
    'Usa al menos 10 caracteres y un máximo de 72 bytes.');
  return bcrypt.hash(password, 10);
}

async function validarOficina(id, transaction) {
  exigir(Number.isInteger(id) && id > 0, 'Selecciona una dependencia para el administrador.');
  const oficina = await Dependencia.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  exigir(oficina?.activa, 'La dependencia debe estar activa.', 409);
}

exports.listar = async (req, res, next) => {
  try {
    res.json(await Usuario.findAll({ attributes: campos, order: [['apellidos','ASC'], ['nombres','ASC']] }));
  } catch (err) { next(err); }
};

function modificar(operacion) {
  return async (req, res, next) => {
    try {
      const crear = req.method === 'POST';
      const resultado = await sequelize.transaction(async transaction => {
        const id = Number(req.params.id);
        exigir(crear || Number.isSafeInteger(id), 'Identificador inválido.');
        // Bloquear en orden para evitar que dos superadministradores se desactiven mutuamente.
        const cuentas = await Usuario.findAll({
          where: { id_usuario: crear ? [req.user.id_usuario] : [req.user.id_usuario, id] },
          order: [['id_usuario','ASC']], lock: transaction.LOCK.UPDATE, transaction,
        });
        const actor = cuentas.find(u => u.id_usuario === req.user.id_usuario);
        exigir(actor?.activo && actor.rol === 'superadmin' && actor.version_sesion === (req.user.version_sesion ?? 0),
          'Sesión no vigente.', 401);
        const actual = cuentas.find(u => u.id_usuario === id);
        exigir(crear || actual, 'Usuario no encontrado.', 404);
        const propia = actual === actor;
        exigir(!propia || operacion === cambiarPassword, 'No puedes editar ni desactivar tu propia cuenta.', 403);
        const cambios = await operacion(req.body || {}, actual, transaction, propia);
        const cuenta = crear ? await Usuario.create(cambios, { transaction })
          : await actual.update({ ...cambios, version_sesion: actual.version_sesion + 1 }, { transaction });
        return Object.fromEntries(campos.map(k => [k, cuenta[k]]));
      });
      res.status(crear ? 201 : 200).json(resultado);
    } catch (err) {
      if (err.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'El correo o DNI ya está registrado.' });
      if (err.status) return res.status(err.status).json({ error: err.message });
      next(err);
    }
  };
}

exports.guardar = modificar(async (datos, actual, transaction) => {
  const { rol, sede } = datos;
  exigir(['estudiante','docente','admin','superadmin'].includes(rol), 'Rol inválido.');
  exigir(Usuario.rawAttributes.sede.values.includes(sede), 'Sede inválida.');
  const email = texto(datos.email, 150, 'correo', true).toLowerCase();
  exigir(/^[^\s@]+@unsaac\.edu\.pe$/.test(email), 'Usa un correo institucional @unsaac.edu.pe.');
  const dni = texto(datos.dni, 8, 'DNI');
  const telefono = texto(datos.telefono, 9, 'teléfono');
  exigir(!dni || /^\d{8}$/.test(dni), 'El DNI debe tener 8 dígitos.');
  exigir(!telefono || /^\d{9}$/.test(telefono), 'El teléfono debe tener 9 dígitos.');
  const id_dependencia = rol === 'admin' ? datos.id_dependencia : null;
  if (rol === 'admin') await validarOficina(id_dependencia, transaction);
  const valores = { nombres: texto(datos.nombres, 100, 'nombres', true),
    apellidos: texto(datos.apellidos, 100, 'apellidos', true), email, dni, telefono, rol, sede,
    codigo_univ: texto(datos.codigo_univ, 20, 'código universitario'), id_dependencia };
  if (!actual) valores.password_hash = await hash(datos.password);
  return valores;
});

exports.estado = modificar(async ({ activo }, actual, transaction) => {
  exigir(typeof activo === 'boolean', 'Estado de cuenta inválido.');
  if (activo && actual.rol === 'admin') await validarOficina(actual.id_dependencia, transaction);
  return { activo };
});

async function cambiarPassword(datos, actual, transaction, propia) {
  if (propia) exigir(typeof datos.actual === 'string' && await bcrypt.compare(datos.actual, actual.password_hash),
    'La contraseña actual es incorrecta.', 403);
  return { password_hash: await hash(datos.password) };
}
exports.password = modificar(cambiarPassword);
