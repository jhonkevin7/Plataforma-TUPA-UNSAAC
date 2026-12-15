const { Op } = require('sequelize');
const { sequelize, Dependencia, Usuario, ProcedimientoTupa, Tramite } = require('../models');

function exigir(condicion, mensaje, status = 400) {
  if (!condicion) throw Object.assign(new Error(mensaje), { status });
}

exports.listar = async (req, res, next) => {
  try {
    const where = req.query.todas === '1' ? {} : { activa: true };
    res.json(await Dependencia.findAll({ where, order: [['nombre', 'ASC']] }));
  } catch (error) { next(error); }
};

// Serializar cambios del árbol para evitar ciclos entre dos ediciones simultáneas.
function modificar(operacion) {
  return async (req, res, next) => {
    try {
      const resultado = await sequelize.transaction(async transaction => {
        const filas = await Dependencia.findAll({ transaction, lock: transaction.LOCK.UPDATE });
        const mapa = new Map(filas.map(d => [d.id_dependencia, d]));
        const actual = mapa.get(Number(req.params.id));
        exigir(req.method === 'POST' || actual, 'Dependencia no encontrada.', 404);
        return operacion(req.body || {}, actual, mapa, transaction);
      });
      res.status(req.method === 'POST' ? 201 : 200).json(resultado);
    } catch (error) { next(error); }
  };
}

exports.guardar = modificar(async (datos, actual, mapa, transaction) => {
  const { tipo, id_padre = null, descripcion = '' } = datos;
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim().replace(/\s+/g, ' ') : '';
  exigir(nombre && nombre.length <= 150, 'El nombre debe tener entre 1 y 150 caracteres.');
  exigir(typeof descripcion === 'string' && descripcion.length <= 2000, 'Descripción inválida o demasiado larga.');
  exigir(Dependencia.rawAttributes.tipo.values.includes(tipo), 'Tipo de dependencia inválido.');
  const vistos = new Set([actual?.id_dependencia]);
  for (let id = id_padre; id != null; id = mapa.get(id).id_padre) {
    exigir(!vistos.has(id), 'La relación crearía un ciclo en la jerarquía.', 409);
    exigir(mapa.get(id)?.activa, 'Selecciona una dependencia superior activa.');
    vistos.add(id);
  }
  const where = { nombre, id_padre };
  if (actual) where.id_dependencia = { [Op.ne]: actual.id_dependencia };
  exigir(!await Dependencia.findOne({ where, transaction }), 'Ya existe ese nombre bajo la misma dependencia superior.', 409);
  const campos = { nombre, tipo, id_padre, descripcion: descripcion.trim() || null };
  return actual ? actual.update(campos, { transaction }) : Dependencia.create(campos, { transaction });
});

exports.cambiarEstado = modificar(async ({ activa }, actual, mapa, transaction) => {
  exigir(typeof activa === 'boolean', 'Indica si la dependencia debe estar activa.');
  const id = actual.id_dependencia;
  if (activa) {
    exigir(!actual.id_padre || mapa.get(actual.id_padre)?.activa, 'Reactiva primero la dependencia superior.', 409);
  } else {
    exigir(![...mapa.values()].some(d => d.activa && d.id_padre === id), 'Reasigna las dependencias subordinadas activas.', 409);
    const relaciones = [
      [ProcedimientoTupa, { id_dep_destino: id, vigente: true }, 'procedimientos vigentes'],
      [Usuario, { id_dependencia: id, activo: true }, 'usuarios activos'],
      [Tramite, { id_dep_actual: id, estado: { [Op.notIn]: ['completado', 'archivado'] } }, 'expedientes abiertos'],
    ];
    for (const [modelo, where, motivo] of relaciones) {
      exigir(!await modelo.findOne({ where, transaction }), 'La dependencia tiene ' + motivo + '. Reasígnalos primero.', 409);
    }
  }
  return actual.update({ activa }, { transaction });
});
