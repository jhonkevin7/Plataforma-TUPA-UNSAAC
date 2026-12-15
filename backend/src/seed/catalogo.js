const { Dependencia, ProcedimientoTupa, Requisito } = require('../models');

module.exports = async function crearCatalogo(transaction) {
  // ── Dependencias ──
  const [secretaria, vrac, diga, uth, decanato] = await Dependencia.bulkCreate([
    { nombre: 'Secretaría General', tipo: 'oficina', descripcion: 'Unidad de Trámite Documentario y Grados/Títulos' },
    { nombre: 'VRAC', tipo: 'vicerrectorado', descripcion: 'Vicerrectorado Académico' },
    { nombre: 'DIGA', tipo: 'oficina', descripcion: 'Dirección General de Administración' },
    { nombre: 'UTH', tipo: 'oficina', descripcion: 'Unidad de Talento Humano' },
    { nombre: 'Facultad de Ingeniería Informática y de Sistemas', tipo: 'facultad', descripcion: 'FIEIM' },
  ], { transaction, returning: true });

  // ── Catálogo TUPA (basado en el catálogo del prototipo) ──
  const catalogo = [
    { codigo: 'EST-01', nombre: 'Expedición de Grado de Bachiller', seccion: 'Grados y Titulos', rol_solicitante: 'estudiante', costo: 150, plazo_dias: 30, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud dirigida al Decano', 'Constancia de egresado', 'Voucher de pago', 'Foto a color 4x4 (2 unidades)', 'Copia DNI'] },
    { codigo: 'EST-02', nombre: 'Expedición de Título Profesional', seccion: 'Grados y Titulos', rol_solicitante: 'estudiante', costo: 250, plazo_dias: 30, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud dirigida al Decano', 'Copia del Grado de Bachiller', 'Voucher de pago', 'Foto a color 4x4 (2 unidades)', 'Copia DNI'] },
    { codigo: 'EST-03', nombre: 'Duplicado de Diploma de Bachiller', seccion: 'Grados y Titulos', rol_solicitante: 'estudiante', costo: 120, plazo_dias: 20, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Denuncia policial (pérdida) o diploma deteriorado', 'Voucher de pago', 'Foto a color 4x4'] },
    { codigo: 'EST-04', nombre: 'Certificado de Estudios Semestral', seccion: 'Certificados', rol_solicitante: 'estudiante', costo: 25, plazo_dias: 5, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'EST-05', nombre: 'Certificado de Estudios Anual', seccion: 'Certificados', rol_solicitante: 'estudiante', costo: 35, plazo_dias: 5, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'EST-06', nombre: 'Constancia de Matrícula', seccion: 'Certificados', rol_solicitante: 'estudiante', costo: 15, plazo_dias: 3, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'EST-07', nombre: 'Constancia de Egresado', seccion: 'Documentos Varios', rol_solicitante: 'estudiante', costo: 20, plazo_dias: 3, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'EST-08', nombre: 'Duplicado de Carné Universitario', seccion: 'Documentos Varios', rol_solicitante: 'estudiante', costo: 15, plazo_dias: 5, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Denuncia policial o carné deteriorado', 'Voucher de pago', 'Foto a color 4x4'] },
    { codigo: 'EST-09', nombre: 'Rectificación de Datos Personales', seccion: 'Documentos Varios', rol_solicitante: 'estudiante', costo: 20, plazo_dias: 10, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Copia DNI', 'Partida de nacimiento actualizada', 'Voucher de pago'] },
    { codigo: 'DOC-01', nombre: 'Constancia de Servicios Docentes', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 30, plazo_dias: 5, id_dep_destino: uth.id_dependencia,
      requisitos: ['Solicitud dirigida a UTH', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'DOC-02', nombre: 'Licencia sin Goce de Haber', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 0, plazo_dias: 15, id_dep_destino: uth.id_dependencia,
      requisitos: ['Solicitud dirigida a UTH', 'Sustento del motivo de licencia', 'Visto bueno del Decanato', 'Copia DNI'] },
    { codigo: 'DOC-03', nombre: 'Reconocimiento de Tiempo de Servicios', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 50, plazo_dias: 20, id_dep_destino: uth.id_dependencia,
      requisitos: ['Solicitud dirigida a UTH', 'Certificados de trabajo previos', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'DOC-04', nombre: 'Certificado de Haber Percibido Haberes', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 25, plazo_dias: 5, id_dep_destino: diga.id_dependencia,
      requisitos: ['Solicitud dirigida a DIGA', 'Voucher de pago', 'Copia DNI'] },
    { codigo: 'DOC-05', nombre: 'Cambio de Categoría Docente', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 0, plazo_dias: 30, id_dep_destino: vrac.id_dependencia,
      requisitos: ['Solicitud dirigida a VRAC', 'Expediente de méritos', 'Resolución de nombramiento', 'Copia DNI'] },
    { codigo: 'DOC-06', nombre: 'Licencia por Estudios de Postgrado', seccion: 'Tramites Administrativos', rol_solicitante: 'docente', costo: 0, plazo_dias: 30, id_dep_destino: vrac.id_dependencia,
      requisitos: ['Solicitud dirigida a VRAC', 'Constancia de admisión al postgrado', 'Visto bueno del Decanato'] },
    { codigo: 'PUB-01', nombre: 'Admisión de Víctimas de Terrorismo', seccion: 'Publico en General', rol_solicitante: 'publico', costo: 0, plazo_dias: 30, id_dep_destino: vrac.id_dependencia,
      requisitos: ['Solicitud simple', 'Resolución de reconocimiento CVR', 'Copia DNI'] },
    { codigo: 'PUB-02', nombre: 'Solicitud de Información Pública', seccion: 'Publico en General', rol_solicitante: 'publico', costo: 0, plazo_dias: 7, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple (Ley N° 27806)', 'Copia DNI', 'Descripción precisa de la información solicitada'] },
    { codigo: 'PUB-03', nombre: 'Solicitud de Convenio Institucional', seccion: 'Publico en General', rol_solicitante: 'publico', costo: 0, plazo_dias: 30, id_dep_destino: vrac.id_dependencia,
      requisitos: ['Carta de presentación institucional', 'Propuesta de convenio', 'Datos del representante legal', 'Copia DNI/RUC'] },
    { codigo: 'PUB-04', nombre: 'Certificación de Documentos UNSAAC', seccion: 'Publico en General', rol_solicitante: 'publico', costo: 10, plazo_dias: 2, id_dep_destino: secretaria.id_dependencia,
      requisitos: ['Solicitud simple', 'Documentos originales a certificar', 'Voucher de pago'] },
    { codigo: 'PUB-05', nombre: 'Inscripción a Cursos de Extensión', seccion: 'Publico en General', rol_solicitante: 'publico', costo: 0, plazo_dias: 3, id_dep_destino: vrac.id_dependencia,
      requisitos: ['Ficha de inscripción', 'Copia DNI', 'Voucher de pago (según curso)'] },
  ];

  for (const item of catalogo) {
    const { requisitos, ...datos } = item;
    const proc = await ProcedimientoTupa.create(datos, { transaction });
    await Requisito.bulkCreate(
      requisitos.map((desc, i) => ({ id_procedimiento: proc.id_procedimiento, descripcion: desc, orden: i + 1 })), { transaction }
    );
  }
  console.log(`✅ ${catalogo.length} procedimientos TUPA creados con sus requisitos.`);

  return secretaria;
};
