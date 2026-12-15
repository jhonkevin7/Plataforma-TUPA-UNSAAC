import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenLogin }) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [abierto, setAbierto] = useState(false);
  const enlaces = [['/', 'Inicio'], ['/#catalogo', 'Procedimientos'], ['/seguimiento','Seguimiento'], ['/status','Estado del servicio']];
  if (usuario) enlaces.push(['admin','superadmin'].includes(usuario.rol) ? ['/panel-admin','Panel Admin'] : ['/mi-panel','Mi panel']);

  return <nav className="navegacion" aria-label="Principal" onKeyDown={e => { if (e.key === 'Escape') setAbierto(false); }}>
    <div className="portal-ancho">
      <Link to="/" className="marca" onClick={() => setAbierto(false)}>
        <svg viewBox="0 0 44 48" width="38" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 3h38v21Q41 37 22 46 3 37 3 24Z" fill="currentColor"/>
          <g stroke="#ffdfab" strokeLinejoin="round"><path d="m8 16 14-8 14 8H8ZM9 31h26M14 35h16M12 19v10m7-10v10m6-10v10m7-10v10"/><circle cx="22" cy="12.5" r=".7"/></g>
        </svg>
        <span>UNSAAC<small>PLATAFORMA TUPA</small></span>
      </Link>
      <div className="nav-links" id="nav-links" data-abierto={abierto}>
        {enlaces.map(([url,label]) => <Link key={url} to={url} aria-current={pathname + hash === url ? 'page' : undefined} onClick={() => setAbierto(false)}>{label}</Link>)}
      </div>
      <div className="flex items-center gap-3">
        {usuario ? <>
          <span className="hidden sm:block text-sm font-bold max-w-36 truncate">{usuario.nombres}<small className="block text-unsaac-red capitalize">{usuario.rol}</small></span>
          <button className="btn-outline-unsaac !px-4 !py-2" onClick={() => { setAbierto(false); logout(); navigate('/'); }}>Salir</button>
        </> : <button className="btn-unsaac nav-login" onClick={() => { setAbierto(false); onOpenLogin(); }}>
          <svg aria-hidden="true" width="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>
          Iniciar sesión
        </button>}
        <button className="nav-menu" aria-expanded={abierto} aria-controls="nav-links" aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setAbierto(!abierto)}>
          <svg width="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={abierto ? 'M4 4l16 16M20 4 4 20' : 'M2 5h20M2 12h20M2 19h20'}/></svg>
        </button>
      </div>
    </div>
  </nav>;
}
