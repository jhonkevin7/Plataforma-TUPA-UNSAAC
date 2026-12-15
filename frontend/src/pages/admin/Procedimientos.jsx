import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Requisitos from './Requisitos';

const ruta = '/admin/procedimientos';
const secciones = {
  'Grados y Titulos': 'Grados y títulos', Certificados: 'Certificados',
  'Documentos Varios': 'Documentos varios', 'Tramites Administrativos': 'Trámites administrativos',
  'Publico en General': 'Público en general',
};
const perfiles = { estudiante: 'Estudiante', docente: 'Docente', publico: 'Público general', todos: 'Todos los perfiles' };
const nuevo = {
  codigo: '', nombre: '', seccion: '', rol_solicitante: '', id_dep_destino: '',
  costo: '', plazo_dias: '', silencio_admin: '', resolucion_ref: '', descripcion: '', documento_inicial: '',
};
const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export default function Procedimientos({ editable }) {
  const [lista, setLista] = useState(null);
  const [oficinas, setOficinas] = useState([]);
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState('');
  const [form, setForm] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    const opciones = { signal: ctrl.signal };
    Promise.all([api.get(ruta, opciones), api.get('/admin/dependencias?todas=1', opciones)])
      .then(([p,d]) => { setLista(p.data); setOficinas(d.data); })
      .catch(() => { if (!ctrl.signal.aborted) setError('No se pudo cargar el catálogo. Vuelve a abrir esta pestaña.'); });
    return () => ctrl.abort();
  }, []);

  if (!lista) return <p role="status">{error || 'Cargando procedimientos…'}</p>;
  const destino = p => oficinas.find(d => d.id_dependencia === p.id_dep_destino)?.nombre || 'Sin destino';
  const visibles = lista.filter(p => (!estado || p.vigente === (estado === 'vigente')) &&
    normalizar([p.codigo, p.nombre, destino(p), perfiles[p.rol_solicitante], secciones[p.seccion]].join(' ')).includes(normalizar(texto)));

  function abrir(datos) {
    setAviso('');
    setError('');
    setForm(datos);
  }

  function campo(nombre) {
    return { className: 'form-input', value: form[nombre] ?? '', required: true,
      onChange: e => setForm({ ...form, [nombre]: e.target.value }) };
  }

  function selector(label, nombre, opciones) {
    return <label>{label}<select {...campo(nombre)}>
      <option value="">Seleccionar…</option>
      {Object.entries(opciones).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
    </select></label>;
  }

  async function guardar(e) {
    e.preventDefault();
    setOcupado(true);
    setError('');
    const id = form.id_procedimiento;
    const valores = Object.fromEntries(Object.keys(nuevo).map(k => [k, form[k]]));
    valores.plazo_dias = Number(form.plazo_dias);
    valores.id_dep_destino = Number(form.id_dep_destino);
    try {
      const { data } = form.cambiar
        ? await api.patch(ruta + '/' + id + '/vigencia', { vigente: !form.vigente })
        : id ? await api.put(ruta + '/' + id, valores) : await api.post(ruta, valores);
      const requisitos = data.requisitos ?? form.requisitos;
      setLista([...lista.filter(p => p.id_procedimiento !== id), { ...data, requisitos }]
        .sort((a,b) => a.codigo.localeCompare(b.codigo, 'es')));
      setForm(null);
      setTexto('');
      setEstado('');
      setAviso(data.codigo + (data.vigente ? ' está publicado.' : ' está guardado fuera del catálogo público.'));
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el procedimiento.');
    } finally { setOcupado(false); }
  }

  return <section className="card-glass p-5 sm:p-7 text-sm">
    <header className="flex flex-wrap justify-between items-center gap-4 mb-6">
      <div>
        <h2 className="font-extrabold text-xl">Procedimientos TUPA</h2>
        <p className="text-slate-600 mt-1">{lista.filter(p => p.vigente).length} vigentes de {lista.length} · {editable ? 'Gestión del catálogo' : 'Solo consulta'}</p>
      </div>
      {editable && !form && <button className="btn-unsaac" onClick={() => abrir(nuevo)}>+ Nuevo procedimiento</button>}
    </header>
    {aviso && <p role="status" className="p-3 mb-4 rounded-lg bg-emerald-50 text-emerald-800">{aviso}</p>}
    {form?.documentos ? <Requisitos procedimiento={form} cancelar={() => abrir(null)} guardar={documentos => {
      const otros = form.requisitos.filter(r => r.tipo !== 'documento');
      setLista(lista.map(p => p.id_procedimiento === form.id_procedimiento ? { ...p, requisitos: [...documentos, ...otros] } : p));
      abrir(null);
      setAviso('Requisitos actualizados para ' + form.codigo + '.');
    }} /> : form ? <form onSubmit={guardar} className="space-y-5 max-w-4xl">
      {form.cambiar ? <p>¿Deseas {form.vigente ? 'retirar del catálogo' : 'publicar'} <strong>{form.nombre}</strong>? Los expedientes registrados se conservarán.</p> : <>
        <h3 className="font-bold text-base">{form.id_procedimiento ? 'Editar procedimiento' : 'Crear borrador'}</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>Código<input {...campo('codigo')} maxLength={20} placeholder="Ej. EST-10"/></label>
          <label>Nombre<input {...campo('nombre')} maxLength={200}/></label>
          {selector('Sección','seccion', secciones)}
          {selector('Solicitantes','rol_solicitante', perfiles)}
          <label>Dependencia responsable<select {...campo('id_dep_destino')}>
            <option value="">Seleccionar…</option>
            {oficinas.filter(d => d.activa || d.id_dependencia === form.id_dep_destino).map(d =>
              <option key={d.id_dependencia} value={d.id_dependencia} disabled={!d.activa}>{d.nombre}{!d.activa && ' (inactiva)'}</option>)}
          </select></label>
          {selector('Silencio administrativo','silencio_admin',{ positivo:'Positivo', negativo:'Negativo' })}
          <label>Costo en soles (0 si es gratuito)<input {...campo('costo')} type="number" min="0" max="999999.99" step="0.01"/></label>
          <label>Plazo en días hábiles<input {...campo('plazo_dias')} type="number" min="1" max="3650"/></label>
          {!form.id_procedimiento && <label>Primer documento obligatorio (PDF)<input {...campo('documento_inicial')} maxLength={300} placeholder="Ej. Solicitud simple"/></label>}
          <label>Resolución de referencia (opcional)<input {...campo('resolucion_ref')} required={false} maxLength={100}/></label>
          <label className="sm:col-span-2">Descripción (opcional)<textarea {...campo('descripcion')} required={false} maxLength={4000}/></label>
        </div>
        {form.vigente && <p className="text-amber-900">Los cambios se mostrarán en el catálogo público al guardar.</p>}
      </>}
      {error && <p role="alert" className="text-red-800 bg-red-50 p-3 rounded-lg">{error}</p>}
      <div className="flex gap-3 flex-wrap">
        <button className="btn-unsaac" disabled={ocupado}>{ocupado ? 'Guardando…' : form.cambiar ? 'Confirmar' : form.id_procedimiento ? 'Guardar cambios' : 'Guardar borrador'}</button>
        <button type="button" disabled={ocupado} className="btn-outline-unsaac" onClick={() => abrir(null)}>Cancelar</button>
      </div>
    </form> : <>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input type="search" className="form-input" aria-label="Buscar procedimiento" placeholder="Código, nombre, perfil, sección u oficina" value={texto} onChange={e => setTexto(e.target.value)}/>
        <select className="form-input sm:!w-52" aria-label="Vigencia" value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Todos los estados</option><option value="vigente">Vigentes</option><option value="inactivo">Sin publicar</option>
        </select>
      </div>
      {!visibles.length && <p role="status">No se encontraron procedimientos.</p>}
      {visibles.map(p => <article key={p.id_procedimiento} className="border-t py-5 flex flex-wrap gap-4 items-start justify-between">
        <div className="flex-1 basis-72 min-w-0 break-words">
          <p className="text-xs font-semibold text-slate-600">{p.codigo} · {secciones[p.seccion]} · {perfiles[p.rol_solicitante]}</p>
          <h3 className="font-bold text-base my-1">{p.nombre}</h3>
          <p>{destino(p)} · {p.plazo_dias} días hábiles · {Number(p.costo) ? 'S/ ' + Number(p.costo).toFixed(2) : 'Gratuito'}</p>
          <details className="mt-2 text-slate-600">
            <summary className="cursor-pointer font-semibold">Ficha y requisitos ({p.requisitos.length})</summary>
            <p>{p.descripcion}</p>
            <p>Silencio administrativo {p.silencio_admin} · {p.resolucion_ref || 'Sin resolución registrada'}</p>
            <ol className="list-decimal pl-5">{p.requisitos.map((r,i) => <li key={r.id_requisito ?? i}>{r.descripcion}</li>)}</ol>
          </details>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <span className={'rounded-full px-3 py-1 text-xs font-semibold ' + (p.vigente ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700')}>{p.vigente ? 'Vigente' : 'Sin publicar'}</span>
          {editable && <>
            <button className="font-bold text-unsaac-red" onClick={() => abrir({...p, documentos:true})}>Requisitos<span className="sr-only"> {p.codigo}</span></button>
            <button className="font-bold text-unsaac-red" onClick={() => abrir(p)}>Editar<span className="sr-only"> {p.codigo}</span></button>
            <button className="font-semibold underline" onClick={() => abrir({...p, cambiar:true})}>{p.vigente ? 'Retirar' : 'Publicar'}<span className="sr-only"> {p.codigo}</span></button>
          </>}
        </div>
      </article>)}
    </>}
  </section>;
}
