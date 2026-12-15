const { ProcedimientoTupa, Requisito, Dependencia } = require('../models');
const { Op } = require('sequelize');

/** GET /api/procedimientos?rol=estudiante&busqueda=grado */
exports.listar = async (req, res) => {
  try {
    const { rol, busqueda, seccion } = req.query;
    const where = { vigente: true };

    if (rol && rol !== 'todos') {
      where[Op.or] = [{ rol_solicitante: rol }, { rol_solicitante: 'todos' }];
    }
    if (seccion) where.seccion = seccion;
    if (busqueda) {
      where.nombre = { [Op.like]: `%${busqueda}%` };
    }

    const procedimientos = await ProcedimientoTupa.findAll({
      where,
      include: [
        { model: Requisito, as: 'requisitos', order: [['orden', 'ASC']] },
        { model: Dependencia, as: 'dependenciaDestino' },
      ],
      order: [['seccion', 'ASC'], ['nombre', 'ASC']],
    });
    res.json(procedimientos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al listar procedimientos.' });
  }
};

/** GET /api/procedimientos/:id */
exports.obtener = async (req, res) => {
  try {
    const procedimiento = await ProcedimientoTupa.findByPk(req.params.id, {
      include: [
        { model: Requisito, as: 'requisitos', order: [['orden', 'ASC']] },
        { model: Dependencia, as: 'dependenciaDestino' },
      ],
    });
    if (!procedimiento?.vigente) return res.status(404).json({ error: 'Procedimiento no encontrado.' });
    res.json(procedimiento);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener procedimiento.' });
  }
};
