const path = require('node:path');
const { open } = require('node:fs/promises');

const formatos = ['PDF', 'JPG', 'JPEG', 'PNG', 'DOC', 'DOCX', 'XLS', 'XLSX', 'ZIP', 'RAR'];

// Una firma identifica la familia del archivo, no garantiza su contenido.
const zip = '504b0304';
const ole = 'd0cf11e0a1b11ae1';
const firmas = {
  PDF: '255044462d', JPG: 'ffd8ff', JPEG: 'ffd8ff', PNG: '89504e470d0a1a0a',
  DOC: ole, XLS: ole, DOCX: zip, XLSX: zip, ZIP: zip, RAR: '526172211a07',
};

async function coincideFirma(archivo, extension) {
  const handle = await open(archivo.path, 'r');
  try {
    const bytes = Buffer.alloc(8);
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
    return bytes.subarray(0, bytesRead).toString('hex').startsWith(firmas[extension]);
  } finally {
    await handle.close();
  }
}

async function vincularArchivos(documentos, archivos, ids) {
  const mapa = new Map(documentos.filter(r => r.tipo === 'documento').map(r => [r.id_requisito, r]));
  const claves = Array.isArray(ids) ? ids : [ids];
  if (claves.length !== archivos.length) return 'Cada archivo debe corresponder a un requisito.';
  for (const [i, archivo] of archivos.entries()) {
    const id = Number(claves[i]);
    const requisito = mapa.get(id);
    if (!requisito) return 'Documento repetido o ajeno al procedimiento. Revisa los requisitos.';
    const extension = path.extname(archivo.originalname).slice(1).toUpperCase();
    if (!archivo.size || archivo.originalname.length > 200) return 'El archivo está vacío o su nombre supera 200 caracteres.';
    if (!formatos.includes(extension) || !requisito.formato_aceptado?.split(',').includes(extension)) {
      return 'Formato incorrecto para «' + requisito.descripcion + '». Se admite ' + requisito.formato_aceptado + '.';
    }
    if (!await coincideFirma(archivo, extension)) return 'La cabecera del archivo no corresponde a ' + extension + '.';
    archivo.id_requisito = id;
    mapa.delete(id);
  }
  const falta = [...mapa.values()].find(r => r.obligatorio);
  if (falta) return 'Falta el documento obligatorio «' + falta.descripcion + '».';
  return null;
}

module.exports = { formatos, vincularArchivos };
