import { useState } from 'react';
import { Link } from 'react-router-dom';

const costo = p => Number(p.costo) ? 'S/ ' + Number(p.costo).toFixed(2) : 'Gratuito';
const peso = f => f.size < 1048576 ? Math.ceil(f.size/1024) + ' KB' : (f.size/1048576).toFixed(1) + ' MB';

export function Ficha({ proc, documentos, archivos }) {
  const obligatorios = documentos.filter(r => r.obligatorio);
  const completos = obligatorios.filter(r => archivos[r.id_requisito]).length;
  return <aside className="sol-ficha">
    <div>
      <p><i className="fa-regular fa-folder-open" aria-hidden="true"/> {proc?.codigo || 'TUPA'}</p>
      <h2>{proc?.nombre || 'Trámite por elegir'}</h2>
    </div>
    {proc ? <>
      <dl>
        <dt>Oficina responsable</dt><dd>{proc.dependenciaDestino?.nombre || 'Por asignar'}</dd>
        <dt>Plazo de atención</dt><dd>{proc.plazo_dias} {proc.plazo_dias === 1 ? 'día hábil' : 'días hábiles'}</dd>
        <dt>Costo del trámite</dt><dd>{costo(proc)}</dd>
      </dl>
      <details>
        <summary>Requisitos ({proc.requisitos.length})</summary>
        <ol>{[...proc.requisitos].sort((a,b) => a.orden-b.orden).map(r =>
          <li key={r.id_requisito}>{r.descripcion}{!r.obligatorio && ' (opcional)'}</li>)}</ol>
      </details>
      <p className="sol-conteo" aria-live="polite">{completos} de {obligatorios.length} documentos obligatorios adjuntos</p>
    </> : <p className="p-5 text-sm">En el siguiente paso podrás elegir el trámite y revisar sus requisitos.</p>}
  </aside>;
}

export function Adjuntos({ documentos, archivos, setArchivos, form, cambiar, proc, setError }) {
  function adjuntar(r,f) {
    setError('');
    if (f) {
      if (!f.size || f.size > 50*1024*1024) return setError('El archivo debe tener contenido y pesar como máximo 50 MB.');
      if (f.name.length > 200) return setError('Acorta el nombre del archivo a 200 caracteres como máximo.');
      const extension = f.name.match(/\.([^.]+)$/)?.[1].toUpperCase();
      if (!r.formato_aceptado.split(',').includes(extension)) return setError('Para «' + r.descripcion + '» selecciona un archivo ' + r.formato_aceptado + '.');
    }
    const copia = { ...archivos };
    if (f) copia[r.id_requisito] = f;
    else delete copia[r.id_requisito];
    setArchivos(copia);
  }

  return <>
    <p className="sol-ayuda">Selecciona un archivo por requisito. El tamaño máximo es de 50 MB por archivo.</p>
    {documentos.map(r => {
      const archivo = archivos[r.id_requisito];
      const formatos = r.formato_aceptado.split(',');
      return <div className="sol-archivo" data-listo={!!archivo} key={r.id_requisito}>
        <div>
          <strong>{r.descripcion}</strong>
          <small>{r.obligatorio ? 'Obligatorio' : 'Opcional'} · {formatos.join(', ')}</small>
        </div>
        <label>
          <i aria-hidden="true" className="fa-solid fa-arrow-up-from-bracket"/> {archivo ? 'Reemplazar' : 'Adjuntar'}
          <span className="sr-only"> {r.descripcion}</span>
          <input type="file" className="sr-only" accept={formatos.map(f => '.' + f.toLowerCase()).join(',')}
            onChange={e => { if (e.target.files.length) adjuntar(r,e.target.files[0]); e.target.value = ''; }}/>
        </label>
        {archivo && <p><span>✓ {archivo.name} · {peso(archivo)}</span>
          <button type="button" onClick={() => adjuntar(r,null)}>Quitar<span className="sr-only"> {archivo.name}</span></button>
        </p>}
      </div>;
    })}
    {Number(proc.costo) > 0 && <label className="sol-extra">Clave de pago · {costo(proc)}
      <input required className="form-input" maxLength={20} value={form.clave_pago} onChange={e => cambiar('clave_pago',e.target.value)} placeholder="Ej. 2026-0001234"/>
    </label>}
    <label className="sol-extra">Observaciones (opcional)
      <textarea className="form-input" rows={3} maxLength={180} value={form.observaciones}
        onChange={e => cambiar('observaciones',e.target.value)} placeholder="Información adicional para la oficina responsable"/>
    </label>
  </>;
}

export function Revision({ form, proc, documentos, archivos, ir, aceptado, aceptar }) {
  return <>
    <p className="sol-ayuda">Comprueba los datos y los archivos antes de enviar. Puedes volver para corregirlos.</p>
    {[
      ['Solicitante', <div key="datos"><strong>{form.nombres}</strong> · DNI {form.dni}<p>{form.email} · {form.telefono}</p></div>],
      ['Procedimiento', <div key="trámite">{proc.nombre} · {costo(proc)}</div>],
      ['Documentos y observaciones', <div key="archivos">
        {documentos.filter(r => archivos[r.id_requisito]).map(r => <p key={r.id_requisito}><strong>{r.descripcion}</strong> · {archivos[r.id_requisito].name}</p>)}
        {form.clave_pago && <p>Clave de pago · {form.clave_pago}</p>}
        {form.observaciones && <p>Observaciones · {form.observaciones}</p>}
      </div>],
    ].map(([titulo,datos],i) => <section className="sol-revision" key={titulo}>
      <h3>{titulo}</h3><button type="button" onClick={() => ir(i+1)}>Editar<span className="sr-only"> {titulo}</span></button>
      {datos}
    </section>)}
    <label className="sol-declaracion">
      <input type="checkbox" checked={aceptado} onChange={e => aceptar(e.target.checked)}/>
      Declaro bajo juramento que los datos y documentos adjuntos son auténticos y me someto a las responsabilidades legales en caso de falsedad.
    </label>
  </>;
}

export function Constancia({ resultado, proc }) {
  const [aviso,setAviso] = useState('');
  const codigo = resultado.codigo_seguimiento;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setAviso('Código copiado.');
    } catch {
      setAviso('Selecciona y copia el código manualmente.');
    }
  }

  return <section className="sol-aviso card-glass text-center">
    <div className="sol-check" aria-hidden="true">✓</div>
    <h1 className="text-2xl font-extrabold mb-3">Solicitud registrada</h1>
    <p>{proc.nombre}</p>
    <div className="rounded-xl p-5 my-5 bg-stone-50">
      <p className="text-sm">Guarda tu código de seguimiento</p>
      <strong className="block text-2xl my-2 text-unsaac-red select-all">{codigo}</strong>
      <button className="underline font-bold text-sm" onClick={copiar}>Copiar código</button>
      <p className="text-sm" role="status">{aviso}</p>
    </div>
    <p className="text-sm">Fecha límite de atención · {new Date(resultado.fecha_limite).toLocaleDateString('es-PE',{dateStyle:'long',timeZone:'UTC'})}</p>
    <p className="mt-3 text-sm text-slate-600">{resultado.correo_preview
      ? <a href={resultado.correo_preview} target="_blank" rel="noreferrer" className="underline">Ver correo de demostración</a>
      : resultado.correo_enviado ? 'Se envió la confirmación al correo indicado.' : 'No se confirmó el envío del correo. Tu solicitud ya está registrada, no necesitas enviarla otra vez.'}</p>
    <div className="flex flex-wrap items-center gap-4 justify-center mt-7">
      <Link className="btn-unsaac" to={'/seguimiento?codigo=' + encodeURIComponent(codigo)}>Ver seguimiento</Link>
      <Link className="font-bold text-unsaac-red" to="/">Volver al inicio</Link>
    </div>
  </section>;
}
