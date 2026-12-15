const { sequelize, ProcedimientoTupa, Dependencia, Requisito, DocumentoAdjunto } = require('../models');
const { formatos } = require('../utils/requisitos');

function exigir(ok, mensaje, status = 400) {
  if (!ok) throw Object.assign(new Error(mensaje), { status });
}

function texto(valor, limite, campo, obligatorio = true) {
  if (!obligatorio && valor == null) return null;
  exigir(typeof valor === 'string' && (!obligatorio || valor.trim()) && valor.trim().length <= limite,
    campo + ' inválido. Máximo ' + limite + ' caracteres.');
  return valor.trim() || null;
}

function validar(datos) {
  const { seccion, rol_solicitante, costo, plazo_dias, silencio_admin, id_dep_destino } = datos;
  for (const campo of ['seccion', 'rol_solicitante', 'silencio_admin']) {
    exigir(ProcedimientoTupa.rawAttributes[campo].values.includes(datos[campo]), 'Valor inválido en ' + campo + '.');
  }
  exigir(['string', 'number'].includes(typeof costo) && /^\d{1,6}(\.\d{1,2})?$/.test(String(costo)),
    'El costo debe estar entre 0 y 999999.99, con hasta dos decimales.');
  exigir(Number.isInteger(plazo_dias) && plazo_dias >= 1 && plazo_dias <= 3650, 'El plazo debe ser de 1 a 3650 días hábiles.');
  return {
    codigo: texto(datos.codigo, 20, 'Código').toUpperCase(),
    nombre: texto(datos.nombre, 200, 'Nombre'),
    descripcion: texto(datos.descripcion, 4000, 'Descripción', false),
    resolucion_ref: texto(datos.resolucion_ref, 100, 'Referencia', false),
    seccion, rol_solicitante, costo, plazo_dias, silencio_admin, id_dep_destino,
  };
}

exports.listar = async (req, res, next) => {
  try {
    res.json(await ProcedimientoTupa.findAll({
      include: [{ model: Requisito, as: 'requisitos' }],
      order: [['codigo', 'ASC'], [{ model: Requisito, as: 'requisitos' }, 'orden', 'ASC']],
    }));
  } catch (error) { next(error); }
};

async function comprobarDestino(id, transaction) {
  exigir(Number.isInteger(id) && id > 0, 'Selecciona una dependencia.');
  const destino = await Dependencia.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  exigir(destino?.activa, 'Selecciona una dependencia activa.', 409);
}

function escribir(operacion) {
  return async (req, res, next) => {
    try {
      const crear = req.method === 'POST';
      const resultado = await sequelize.transaction(async transaction => {
        const actual = crear ? null : await ProcedimientoTupa.findByPk(req.params.id, {
          transaction, lock: transaction.LOCK.UPDATE,
        });
        exigir(crear || actual, 'Procedimiento no encontrado.', 404);
        return operacion(req.body || {}, actual, transaction);
      });
      res.status(crear ? 201 : 200).json(resultado);
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'El código ya está registrado.' });
      if (error.status) return res.status(error.status).json({ error: error.message });
      next(error);
    }
  };
}

exports.guardar = escribir(async (datos, actual, transaction) => {
  const campos = validar(datos);
  await comprobarDestino(campos.id_dep_destino, transaction);
  if (actual) return actual.update(campos, { transaction });
  // El formulario de solicitud requiere al menos un documento.
  const descripcion = texto(datos.documento_inicial, 300, 'Documento inicial');
  const nuevo = await ProcedimientoTupa.create({ ...campos, vigente: false }, { transaction });
  await Requisito.create({ id_procedimiento: nuevo.id_procedimiento, descripcion, tipo: 'documento' }, { transaction });
  return nuevo.reload({ include: [{ model: Requisito, as: 'requisitos' }], transaction });
});

exports.requisitos = escribir(async ({ requisitos, originales }, actual, transaction) => {
  const id_procedimiento = actual.id_procedimiento;
  const previos = await Requisito.findAll({
    where: { id_procedimiento, tipo: 'documento' }, transaction, lock: transaction.LOCK.UPDATE,
    order: [['orden', 'ASC'], ['id_requisito', 'ASC']],
  });
  exigir(Array.isArray(requisitos) && requisitos.length >= 1 && requisitos.length <= 10,
    'Configura entre 1 y 10 documentos.');
  exigir(Array.isArray(originales) && originales.length === previos.length && previos.every((r,i) =>
    ['id_requisito','descripcion','formato_aceptado','obligatorio','orden'].every(k => originales[i]?.[k] === r[k])),
    'La lista cambió. Actualiza la página antes de guardar.', 409);
  const pendientes = new Map(previos.map(r => [r.id_requisito, r]));
  const nombres = new Set();
  const resultado = [];
  for (const r of requisitos) {
    const descripcion = texto(r?.descripcion, 300, 'Descripción');
    const clave = descripcion.toLowerCase().replace(/\s+/g, ' ');
    exigir(!nombres.has(clave), 'Hay documentos con el mismo nombre.');
    nombres.add(clave);
    exigir(typeof r.obligatorio === 'boolean', 'Indica si el documento es obligatorio.');
    const opciones = r.formato_aceptado?.split?.(',') || [];
    exigir(opciones.length && opciones.every(f => formatos.includes(f)), 'Formato no admitido.');
    const campos = { descripcion, obligatorio: r.obligatorio, orden: resultado.length + 1,
      formato_aceptado: [...new Set(opciones)].join(',') };
    if (r.id_requisito != null) {
      const registro = pendientes.get(r.id_requisito);
      exigir(registro, 'El requisito está repetido o pertenece a otro trámite.');
      pendientes.delete(r.id_requisito);
      resultado.push(await registro.update(campos, { transaction }));
    } else {
      resultado.push(await Requisito.create({ ...campos, id_procedimiento, tipo: 'documento' }, { transaction }));
    }
  }
  exigir(resultado.some(r => r.obligatorio), 'Debe quedar al menos un documento obligatorio.');
  for (const registro of pendientes.values()) {
    const usado = await DocumentoAdjunto.findOne({ where: { id_requisito: registro.id_requisito }, transaction });
    exigir(!usado, 'Hay archivos vinculados a «' + registro.descripcion + '». Puedes marcarlo como opcional.', 409);
    await registro.destroy({ transaction });
  }
  return resultado;
});

exports.vigencia = escribir(async ({ vigente }, actual, transaction) => {
  exigir(typeof vigente === 'boolean', 'La vigencia debe ser un valor booleano.');
  if (vigente) {
    await comprobarDestino(actual.id_dep_destino, transaction);
    exigir(await Requisito.count({ where: { id_procedimiento: actual.id_procedimiento, tipo: 'documento' }, transaction }),
      'Se necesita al menos un requisito documental para publicar.', 409);
  }
  return actual.update({ vigente }, { transaction });
});
