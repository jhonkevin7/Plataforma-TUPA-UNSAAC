import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';

const fecha = new Intl.DateTimeFormat('es-PE', { dateStyle:'medium', timeStyle:'short', timeZone:'America/Lima' });
const limite = new Intl.DateTimeFormat('es-PE', { dateStyle:'medium', timeZone:'UTC' });

export default function Seguimiento() {
  const [params, setParams] = useSearchParams();
  const consulta = params.get('codigo')?.trim().toUpperCase() || '';
  const [codigo, setCodigo] = useState(consulta);
  const [tramite, setTramite] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    window.scrollTo(0,0);
    setCodigo(consulta);
    setError('');
    setTramite(null);
    setCargando(Boolean(consulta));
    if (!consulta) return;
    const ctrl = new AbortController();
    api.get('/tramites/seguimiento/' + encodeURIComponent(consulta), { signal:ctrl.signal })
      .then(({ data }) => setTramite(data))
      .catch(err => {
        if (!ctrl.signal.aborted) setError(err.response?.status === 404
          ? 'No encontramos ese código. Revisa los números y guiones de tu constancia.'
          : 'No pudimos consultar el expediente. Vuelve a intentarlo en unos momentos.');
      })
      .finally(() => { if (!ctrl.signal.aborted) setCargando(false); });
    return () => ctrl.abort();
  }, [consulta,intento]);

  function consultar(e) {
    e.preventDefault();
    const valor = codigo.trim().toUpperCase();
    if (!valor) return;
    if (valor === consulta) setIntento(i => i + 1);
    else setParams({ codigo:valor });
  }

  return <div className="mx-auto max-w-3xl px-5 py-9 md:py-14">
    <Link to="/" className="text-sm font-bold text-unsaac-red hover:underline">← Volver al inicio</Link>
    <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-6">Seguimiento de trámite</h1>
    <p className="mt-3 text-slate-600">Ingresa el código que recibiste al registrar tu solicitud.</p>
    <section className="card-glass p-5 md:p-7 mt-7">
      <form onSubmit={consultar}>
        <label htmlFor="codigo" className="form-label">Código de seguimiento</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input id="codigo" className="form-input min-w-0" placeholder="Ej. TR-2026-48945" required pattern=".*\S.*"
            value={codigo} onChange={e => setCodigo(e.target.value)}/>
          <button className="btn-unsaac" disabled={cargando}>{cargando ? 'Consultando…' : 'Consultar'}</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-900">{error}</p>}
    </section>
    {tramite && <section className="card-glass p-5 md:p-7 mt-5" aria-live="polite">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div><p className="text-xs font-bold tracking-wider text-unsaac-red">{tramite.codigo_seguimiento}</p>
          <h2 className="text-xl font-extrabold mt-1">{tramite.procedimiento?.nombre || 'Expediente'}</h2></div>
        <StatusBadge estado={tramite.estado}/>
      </div>
      <dl className="grid sm:grid-cols-2 gap-4 my-6 bg-stone-50 p-4 rounded-xl text-sm">
        <div><dt className="text-slate-600">Oficina responsable</dt><dd className="font-bold mt-1">{tramite.dependenciaActual?.nombre || 'Por asignar'}</dd></div>
        <div><dt className="text-slate-600">Fecha límite</dt><dd className="font-bold mt-1">{tramite.fecha_limite ? limite.format(new Date(tramite.fecha_limite)) : 'Sin fecha asignada'}</dd></div>
      </dl>
      <h3 className="font-extrabold text-lg mb-5">Historial del expediente</h3>
      <ol className="ml-2">
        {tramite.historial.map((h,i) => <li key={i} className="relative border-l-2 border-stone-200 pl-6 pb-6 last:pb-0 last:border-transparent">
          <span className={'absolute -left-2 top-1 h-3.5 w-3.5 rounded-full ' + (i ? 'bg-stone-300' : 'bg-unsaac-red ring-4 ring-red-100')}/>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge estado={h.estado_nuevo}/>
            <time className="text-sm text-slate-600" dateTime={h.fecha_cambio}>{fecha.format(new Date(h.fecha_cambio))}</time>
          </div>
          {h.dependenciaDestino && <p className="text-sm mt-2">{h.dependenciaDestino.nombre}</p>}
        </li>)}
      </ol>
      {!tramite.historial.length && <p className="text-slate-600 text-sm">No hay movimientos registrados.</p>}
    </section>}
  </div>;
}
