import { useEffect, useState } from 'react';
import { Navigate, NavLink, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Dependencias from './Dependencias';
import Procedimientos from './Procedimientos';
import Usuarios from './Usuarios';
import Actividad from './Actividad';
import './panel.css';

const secciones = {
  resumen: ['Resumen', 'fa-grip'],
  bandeja: ['Expedientes', 'fa-folder-open'],
  reportes: ['Reportes', 'fa-chart-column'],
  dependencias: ['Dependencias', 'fa-building-columns'],
  tupa: ['Procedimientos TUPA', 'fa-book-open'],
  usuarios: ['Usuarios', 'fa-users'],
};

export default function PanelAdmin() {
  const { usuario, isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const [oficina,setOficina] = useState('');
  const [abierto,setAbierto] = useState(false);
  const global = usuario?.rol === 'superadmin';
  const autorizado = isAuthenticated && (global || usuario?.rol === 'admin');
  const opciones = Object.keys(secciones).filter(k => k !== 'usuarios' || global);
  const actual = opciones.includes(params.get('vista')) ? params.get('vista') : 'resumen';
  const nombre = secciones[actual][0];

  useEffect(() => {
    if (!autorizado || global) return;
    const ctrl = new AbortController();
    api.get('/auth/me', { signal:ctrl.signal })
      .then(({data}) => setOficina(data.dependencia?.nombre || 'Sin dependencia asignada'))
      .catch(() => { if (!ctrl.signal.aborted) setOficina('Oficina no disponible'); });
    return () => ctrl.abort();
  }, [autorizado,global,usuario?.id_usuario]);

  useEffect(() => {
    setAbierto(false);
    window.scrollTo(0,0);
  }, [actual]);

  if (!isAuthenticated) return <Navigate to="/" replace/>;
  if (!autorizado) return <p className="p-12 text-center">No tienes permisos para ver esta sección.</p>;

  return <div className="admin-layout">
    <aside className="admin-side" onKeyDown={e => { if (e.key === 'Escape') setAbierto(false); }}>
      <div className="admin-brand"><span><i className="fa-solid fa-building-columns" aria-hidden="true"/></span>
        <div>Administración<small>{global ? 'Vista institucional' : oficina || 'Mi dependencia'}</small></div>
      </div>
      <button className="admin-toggle" aria-expanded={abierto} aria-controls="admin-links" onClick={() => setAbierto(!abierto)}>
        <i className="fa-solid fa-bars" aria-hidden="true"/> Secciones
      </button>
      <nav id="admin-links" data-open={abierto} aria-label="Administración">
        {opciones.map((k,i) => <div key={k}>
          {(i === 0 || i === 3) && <p>{i ? 'Mantenimiento' : 'Gestión'}</p>}
          <NavLink to={'?vista=' + k} aria-current={actual === k ? 'page' : 'false'} data-current={actual === k}
            onClick={() => setAbierto(false)}>
            <i className={'fa-solid ' + secciones[k][1]} aria-hidden="true"/>{secciones[k][0]}
          </NavLink>
        </div>)}
      </nav>
      <div className="admin-profile">
        <span>{usuario.nombres[0]}{usuario.apellidos[0]}</span>
        <div>{usuario.nombres} {usuario.apellidos}<small>{global ? 'Superadministrador' : 'Administrador de oficina'}</small></div>
      </div>
    </aside>
    <div className="admin-content">
      <header className="admin-heading">
        <div>
          <p>Panel administrativo <span aria-hidden="true">/</span> {global ? 'UNSAAC' : oficina || 'Mi dependencia'}</p>
          <h1>{actual === 'bandeja' ? 'Bandeja de expedientes' : nombre}</h1>
        </div>
        <time><i className="fa-regular fa-calendar" aria-hidden="true"/> {new Date().toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Lima'})}</time>
      </header>
      {actual === 'usuarios' && global && <Usuarios/>}
      {actual === 'tupa' && <Procedimientos editable={global}/>}
      {actual === 'dependencias' && <Dependencias editable={global}/>}
      {['resumen','bandeja','reportes'].includes(actual) && <Actividad key={actual} vista={actual}/>}
    </div>
  </div>;
}
