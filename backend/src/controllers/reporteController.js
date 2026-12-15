const { Op, fn, col, literal } = require('sequelize');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { Tramite, ProcedimientoTupa, Dependencia } = require('../models');

async function calcularEstadisticas({ query: { desde, hasta, id_dependencia }, alcance }) {
  const where = { ...alcance };
  if (desde && hasta) where.fecha_registro = { [Op.between]: [desde, hasta] };
  if (!alcance.id_dep_actual && id_dependencia) where.id_dep_actual = id_dependencia;

  const tramites = await Tramite.findAll({
    where,
    include: [{ model: ProcedimientoTupa, as: 'procedimiento' }, { model: Dependencia, as: 'dependenciaActual' }],
  });

  const total = tramites.length;
  const aprobados = tramites.filter(t => t.estado === 'aprobado').length;
  const archivados = tramites.filter(t => t.estado === 'archivado').length;
  const completados = tramites.filter(t => t.estado === 'completado').length;
  const pendientes = tramites.filter(t => t.estado === 'registrado').length;
  const enRevision = tramites.filter(t => t.estado === 'en_revision').length;
  const observados = tramites.filter(t => t.estado === 'observado').length;

  // días promedio de atención (solo completados, entre registro y última actualización)
  const completadosConTiempo = tramites.filter(t => t.estado === 'completado');
  const diasPromedio = completadosConTiempo.length
    ? (
        completadosConTiempo.reduce((acc, t) => {
          const dias = (new Date(t.updatedAt) - new Date(t.fecha_registro)) / (1000 * 60 * 60 * 24);
          return acc + dias;
        }, 0) / completadosConTiempo.length
      ).toFixed(1)
    : 0;

  // por sección/tipo
  const porTipo = {};
  tramites.forEach(t => {
    const seccion = t.procedimiento ? t.procedimiento.seccion : 'Otros';
    porTipo[seccion] = (porTipo[seccion] || 0) + 1;
  });

  // por dependencia
  const porDependencia = Object.create(null);
  tramites.forEach(t => {
    const dep = t.dependenciaActual ? t.dependenciaActual.nombre : 'Sin asignar';
    porDependencia[dep] = (porDependencia[dep] || 0) + 1;
  });

  return {
    total, completados, aprobados, archivados, pendientes, enRevision, observados,
    diasPromedio: Number(diasPromedio),
    porTipo, porDependencia,
    tramites,
  };
}

/** GET /api/reportes/estadisticas?desde=&hasta=&id_dependencia= */
exports.estadisticas = async (req, res) => {
  try {
    const stats = await calcularEstadisticas(req);
    const { tramites, ...resumen } = stats;
    res.json(resumen);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al calcular estadísticas.' });
  }
};

/** GET /api/reportes/exportar/excel */
exports.exportarExcel = async (req, res) => {
  try {
    const { tramites, ...resumen } = await calcularEstadisticas(req);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'PLADDES UNSAAC';

    const hojaResumen = workbook.addWorksheet('Resumen');
    hojaResumen.columns = [{ header: 'Indicador', key: 'k', width: 30 }, { header: 'Valor', key: 'v', width: 20 }];
    hojaResumen.addRows([
      { k: 'Total tramitados', v: resumen.total },
      { k: 'Completados', v: resumen.completados },
      { k: 'Aprobados', v: resumen.aprobados },
      { k: 'Archivados', v: resumen.archivados },
      { k: 'Pendientes', v: resumen.pendientes },
      { k: 'En revisión', v: resumen.enRevision },
      { k: 'Observados', v: resumen.observados },
      { k: 'Días promedio de atención', v: resumen.diasPromedio },
    ]);
    hojaResumen.getRow(1).font = { bold: true };

    const hojaDetalle = workbook.addWorksheet('Detalle de trámites');
    hojaDetalle.columns = [
      { header: 'Código', key: 'codigo', width: 18 },
      { header: 'Interesado', key: 'interesado', width: 28 },
      { header: 'Trámite', key: 'tramite', width: 32 },
      { header: 'Dependencia', key: 'dependencia', width: 22 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Fecha registro', key: 'fecha', width: 16 },
    ];
    hojaDetalle.getRow(1).font = { bold: true };
    tramites.forEach(t => {
      hojaDetalle.addRow({
        codigo: t.codigo_seguimiento,
        interesado: t.interesado_nombres,
        tramite: t.procedimiento ? t.procedimiento.nombre : t.asunto,
        dependencia: t.dependenciaActual ? t.dependenciaActual.nombre : '-',
        estado: t.estado,
        fecha: new Date(t.fecha_registro).toLocaleDateString('es-PE'),
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=reporte_pladdes.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al exportar a Excel.' });
  }
};

/** GET /api/reportes/exportar/pdf */
exports.exportarPDF = async (req, res) => {
  try {
    const { tramites, ...resumen } = await calcularEstadisticas(req);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=reporte_pladdes.pdf');

    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(res);

    doc.fillColor('#6f1521').fontSize(20).text('PLADDES — Reporte de Trámites TUPA', { align: 'left' });
    doc.fillColor('#000').fontSize(10).text(`Generado: ${new Date().toLocaleString('es-PE')}`, { align: 'left' });
    doc.moveDown(1.5);

    doc.fontSize(13).text('Resumen general', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Total tramitados: ${resumen.total}`);
    doc.text(`Completados: ${resumen.completados}`);
    doc.text(`Aprobados: ${resumen.aprobados}`);
    doc.text(`Archivados: ${resumen.archivados}`);
    doc.text(`Pendientes: ${resumen.pendientes}`);
    doc.text(`En revisión: ${resumen.enRevision}`);
    doc.text(`Observados: ${resumen.observados}`);
    doc.text(`Días promedio de atención: ${resumen.diasPromedio}`);
    doc.moveDown(1);

    doc.fontSize(13).text('Detalle de trámites', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(9);
    tramites.forEach(t => {
      doc.text(
        `${t.codigo_seguimiento}  |  ${t.interesado_nombres}  |  ${t.procedimiento ? t.procedimiento.nombre : t.asunto}  |  ${t.estado}`
      );
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al exportar a PDF.' });
  }
};
