import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Status() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/status')
      .then(({ data }) => setStatus(data))
      .catch(() => setStatus({
        servicio: 'PLADDES API',
        estado: 'desconocido',
        mantenimiento_programado: false,
        mensaje: 'No se pudo consultar el estado del servicio.',
        aviso: null,
        ultima_actualizacion: new Date().toISOString(),
      }))
      .finally(() => setLoading(false));
  }, []);

  const isMantenimiento = status?.estado === 'mantenimiento';
  const badgeClass = isMantenimiento ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700';
  const panelClass = isMantenimiento ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800';
  const icon = isMantenimiento ? 'fa-solid fa-wrench' : 'fa-solid fa-circle-check';

  if (loading) {
    return <div className="max-w-3xl mx-auto px-6 py-20 text-center text-slate-500">Consultando estado del servicio...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 animate-fadein">
      <div className="card-glass p-8 md:p-10">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-[0.24em] text-slate-400">Estado del servicio</div>
            <h1 className="text-3xl md:text-4xl font-extrabold mt-2">PLADDES · {isMantenimiento ? 'Mantenimiento programado' : 'Operativo'}</h1>
            <p className="text-slate-500 mt-2 max-w-2xl">
              Información pública sobre la disponibilidad actual de la plataforma TUPA de la UNSAAC.
            </p>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold ${badgeClass}`}>
            <i className={icon}></i>
            {isMantenimiento ? 'EN MANTENIMIENTO' : 'OPERATIVO'}
          </div>
        </div>

        <div className={`rounded-3xl border p-5 mb-6 ${panelClass}`}>
          <div className="flex items-start gap-3">
            <div className="text-2xl"><i className={icon}></i></div>
            <div>
              <div className="font-extrabold text-lg mb-1">{isMantenimiento ? 'Mantenimiento programado' : 'Todos los servicios están funcionando'}</div>
              <div className="text-sm">{status?.mensaje}</div>
            </div>
          </div>
        </div>

        {status?.aviso && (
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div className="bg-slate-50 rounded-2xl p-4 text-sm border border-slate-100">
              <div className="text-slate-400 text-[11px] font-bold uppercase mb-2">Inicio</div>
              <div className="font-semibold text-slate-700">{status.aviso.inicio || 'No especificado'}</div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 text-sm border border-slate-100">
              <div className="text-slate-400 text-[11px] font-bold uppercase mb-2">Fin estimado</div>
              <div className="font-semibold text-slate-700">{status.aviso.fin || 'No especificado'}</div>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">Qué significa esto</div>
            <div className="text-sm text-slate-600">
              {isMantenimiento
                ? 'La plataforma puede presentar demoras o indisponibilidad temporal durante la ventana de mantenimiento programado.'
                : 'La plataforma está disponible para el registro, seguimiento y gestión de trámites en línea.'}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">Última actualización</div>
            <div className="text-sm font-semibold text-slate-700">
              {new Date(status?.ultima_actualizacion || Date.now()).toLocaleString('es-PE')}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-unsaac">Volver al inicio</Link>
          <Link to="/seguimiento" className="btn-outline-unsaac">Consultar seguimiento</Link>
        </div>
      </div>
    </div>
  );
}
