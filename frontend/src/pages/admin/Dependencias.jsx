import { useEffect, useState } from 'react';
import api from '../../api/axios';

const tipos = { oficina: 'Oficina', facultad: 'Facultad', escuela: 'Escuela', vicerrectorado: 'Vicerrectorado' };
const ruta = '/admin/dependencias';
const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function Dependencias({ editable }) {
  const [lista, setLista] = useState(null);
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState('');
  const [form, setForm] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get(ruta, { params: { todas: 1 }, signal: controller.signal })
      .then(r => setLista(r.data))
      .catch(() => { if (!controller.signal.aborted) setError('No se pudo cargar el directorio. Actualiza la página.'); });
    return () => controller.abort();
  }, []);

  if (!lista) return <p role="status">{error || 'Cargando dependencias…'}</p>;
  const mapa = new Map(lista.map(d => [d.id_dependencia, d]));
  const visibles = lista.filter(d => (!estado || d.activa === (estado === 'activas')) &&
    normalizar(d.nombre + ' ' + tipos[d.tipo]).includes(normalizar(texto)));

  function superiorValido(d) {
    const vistos = new Set([form.id_dependencia]);
    for (let nodo = d; nodo; nodo = mapa.get(nodo.id_padre)) {
      if (!nodo.activa || vistos.has(nodo.id_dependencia)) return false;
      vistos.add(nodo.id_dependencia);
    }
    return true;
  }

  function editar(d) {
    setError('');
    setAviso('');
    setForm(d);
  }

  async function guardar(event) {
    event.preventDefault();
    const { id_dependencia: id, nombre, tipo, descripcion, id_padre, cambiar } = form;
    const campos = { nombre, tipo, descripcion: descripcion || '', id_padre: Number(id_padre) || null };
    setOcupado(true);
    setError('');
    try {
      const { data } = cambiar
        ? await api.patch(ruta + '/' + id + '/estado', { activa: !form.activa })
        : id ? await api.put(ruta + '/' + id, campos) : await api.post(ruta, campos);
      setLista([...lista.filter(d => d.id_dependencia !== data.id_dependencia), data]
        .sort((a,b) => a.nombre.localeCompare(b.nombre, 'es')));
      setForm(null);
      setTexto('');
      setEstado('');
      setAviso(data.nombre + (cambiar ? (data.activa ? ' se reactivó.' : ' se desactivó.') : ' se guardó correctamente.'));
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar. Inténtalo de nuevo.');
    } finally { setOcupado(false); }
  }

  return <section className="card-glass p-5 sm:p-7 text-sm">
    <header className="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div>
        <h2 className="font-extrabold text-xl">Directorio de dependencias</h2>
        <p className="text-slate-600 mt-1">{lista.filter(d => d.activa).length} activas de {lista.length} · {editable ? 'Gestión institucional' : 'Solo consulta'}</p>
      </div>
      {editable && !form && <button className="btn-unsaac" onClick={() => editar({ nombre: '', tipo: 'oficina' })}>+ Nueva dependencia</button>}
    </header>
    {aviso && <p role="status" className="bg-emerald-50 text-emerald-800 rounded-xl p-3 mb-4">{aviso}</p>}
    {form ? <form onSubmit={guardar} className="max-w-2xl space-y-4">
      {form.cambiar ? <p>¿Deseas {form.activa ? 'desactivar' : 'reactivar'} <strong>{form.nombre}</strong>? Se conservará su historial.</p> : <>
        <h3 className="font-bold">{form.id_dependencia ? 'Editar dependencia' : 'Nueva dependencia'}</h3>
        <label className="block">Nombre
          <input className="form-input" required maxLength={150} value={form.nombre} onChange={e => setForm({...form, nombre:e.target.value})}/>
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>Tipo<select className="form-input" value={form.tipo} onChange={e => setForm({...form, tipo:e.target.value})}>
            {Object.entries(tipos).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select></label>
          <label>Dependencia superior<select className="form-input" value={form.id_padre ?? ''} onChange={e => setForm({...form, id_padre:e.target.value})}>
            <option value="">Sin dependencia superior</option>
            {lista.filter(superiorValido).map(d => <option key={d.id_dependencia} value={d.id_dependencia}>{d.nombre}</option>)}
          </select></label>
        </div>
        <label className="block">Descripción (opcional)
          <textarea className="form-input" maxLength={2000} rows={3} value={form.descripcion ?? ''} onChange={e => setForm({...form, descripcion:e.target.value})}/>
        </label>
      </>}
      {error && <p role="alert" className="text-red-800 bg-red-50 rounded-lg p-3">{error}</p>}
      <div className="flex gap-3 flex-wrap">
        <button disabled={ocupado} className="btn-unsaac">{ocupado ? 'Guardando…' : form.cambiar ? 'Confirmar' : 'Guardar dependencia'}</button>
        <button type="button" disabled={ocupado} className="btn-outline-unsaac" onClick={() => editar(null)}>Cancelar</button>
      </div>
    </form> : <>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input type="search" aria-label="Buscar dependencia" className="form-input" placeholder="Buscar por nombre o tipo" value={texto} onChange={e => setTexto(e.target.value)}/>
        <select aria-label="Estado de la dependencia" className="form-input sm:!w-52" value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Todos los estados</option><option value="activas">Activas</option><option value="inactivas">Inactivas</option>
        </select>
      </div>
      {!visibles.length && <p role="status" className="py-8 text-center text-slate-600">No hay dependencias que coincidan.</p>}
      {visibles.map(d => <article key={d.id_dependencia} className="flex flex-wrap gap-4 justify-between items-center py-4 border-t border-slate-200">
        <div className="min-w-0 break-words flex-1 basis-64">
          <h3 className="font-bold text-base">{d.nombre}</h3>
          <p className="text-slate-600">{tipos[d.tipo]} · {mapa.get(d.id_padre)?.nombre || 'Sin dependencia superior'}</p>
          {d.descripcion && <p className="mt-1 text-slate-600">{d.descripcion}</p>}
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <span className={'rounded-full text-xs font-semibold px-3 py-1 ' + (d.activa ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700')}>{d.activa ? 'Activa' : 'Inactiva'}</span>
          {editable && <>
            <button className="font-bold text-unsaac-red" onClick={() => editar(d)}>Editar<span className="sr-only"> {d.nombre}</span></button>
            <button className="font-semibold underline" onClick={() => editar({...d, cambiar:true})}>{d.activa ? 'Desactivar' : 'Reactivar'}<span className="sr-only"> {d.nombre}</span></button>
          </>}
        </div>
      </article>)}
    </>}
  </section>;
}
