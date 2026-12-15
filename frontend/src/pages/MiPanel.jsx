import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function MiPanel() {
  const { usuario, isAuthenticated } = useAuth();
  const [tramites, setTramites] = useState([]);
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      api.get('/tramites/mis-tramites'),
      api.get('/tramites/mis-notificaciones'),
    ]).then(([t, n]) => {
      setTramites(t.data);
      setNotificaciones(n.data);
    }).finally(() => setCargando(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/" replace />;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 animate-fadein">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold">Hola, {usuario.nombres} 👋</h1>
        <p className="text-slate-500 text-sm">Este es tu panel personal de trámites y notificaciones.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        {/* Mis trámites */}
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2"><i className="fa-regular fa-folder-open text-unsaac-red"></i>Mis Trámites</h3>
            <Link to="/#catalogo" className="text-xs font-bold text-unsaac-red hover:underline">+ Nuevo Trámite</Link>
          </div>
          {cargando ? (
            <div className="text-center text-slate-400 py-8"><i className="fa-solid fa-spinner fa-spin"></i></div>
          ) : tramites.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">Aún no tienes trámites registrados.</p>
          ) : (
            <div className="space-y-3">
              {tramites.map((t) => (
                <Link key={t.id_tramite} to={`/seguimiento?codigo=${t.codigo_seguimiento}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition border border-slate-100">
                  <div>
                    <div className="font-semibold text-sm">{t.procedimiento?.nombre}</div>
                    <div className="text-xs text-slate-400">{t.codigo_seguimiento} · {new Date(t.fecha_registro).toLocaleDateString('es-PE')}</div>
                  </div>
                  <StatusBadge estado={t.estado} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Notificaciones */}
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2"><i className="fa-solid fa-bell text-unsaac-red"></i>Notificaciones</h3>
            {notificaciones.length > 0 && <span className="bg-unsaac-red text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">{notificaciones.length}</span>}
          </div>
          {cargando ? (
            <div className="text-center text-slate-400 py-8"><i className="fa-solid fa-spinner fa-spin"></i></div>
          ) : notificaciones.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No tienes notificaciones nuevas.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {notificaciones.map((n) => (
                <div key={n.id_notificacion} className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-sm">
                  <div className="font-semibold">{n.asunto}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{new Date(n.createdAt).toLocaleString('es-PE')}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
