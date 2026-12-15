import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ProcedimientoCard from '../components/ProcedimientoCard';
import Paisaje from '../components/Paisaje';

const filtros = { todos: 'Todos', estudiante: 'Estudiantes', docente: 'Docentes', publico: 'Público general' };
const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const irAlCatalogo = () => document.getElementById('catalogo')?.scrollIntoView({ block: 'start' });

export default function Landing() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [lista, setLista] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [codigo, setCodigo] = useState('');

  useEffect(() => {
    setFiltro(['estudiante','docente'].includes(usuario?.rol) ? usuario.rol : 'todos');
  }, [usuario?.rol]);

  useEffect(() => {
    if (location.hash === '#catalogo') irAlCatalogo();
    else window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    const ctrl = new AbortController();
    setFallo(false);
    api.get('/procedimientos', { signal: ctrl.signal })
      .then(({ data }) => setLista(data))
      .catch(() => { if (!ctrl.signal.aborted) setFallo(true); });
    return () => ctrl.abort();
  }, [intento]);

  const palabras = normalizar(busqueda).split(/\s+/);
  const visibles = (lista || []).filter(p => {
    if (filtro !== 'todos' && !['todos', filtro].includes(p.rol_solicitante)) return false;
    const texto = normalizar([p.nombre,p.codigo,p.seccion,p.dependenciaDestino?.nombre].join(' '));
    return palabras.every(palabra => texto.includes(palabra));
  });

  function consultar(e) {
    e.preventDefault();
    const valor = codigo.trim().toUpperCase();
    if (valor) navigate('/seguimiento?codigo=' + encodeURIComponent(valor));
  }

  return (
    <>
      <section className="portada">
        <Paisaje/>
        <div className="portal-ancho relative">
          <div className="portada-texto">
            <p className="portada-etiqueta">Universidad Nacional de San Antonio Abad del Cusco</p>
            <h1>Trámites digitales</h1>
            <p className="portada-bajada">Consulta requisitos, costos y plazos. Inicia tu solicitud en línea.</p>
            <form role="search" className="buscador" onSubmit={e => { e.preventDefault(); irAlCatalogo(); }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
              <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)}
                aria-label="Buscar procedimiento por nombre, código u oficina" placeholder="¿Qué trámite buscas?"/>
              <button>Buscar</button>
            </form>
          </div>
        </div>
      </section>
      <section className="seguimiento-banda">
        <div className="portal-ancho">
          <div className="flex items-center gap-4">
            <div className="seguimiento-icono">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21H4V3h10l5 5v3M13 3v6h6M8 12h3m-3 4h2"/><circle cx="17" cy="17" r="4"/><path d="m20 20 2 2"/>
              </svg>
            </div>
            <div><h2 className="font-extrabold text-lg">Seguimiento de trámite</h2>
              <p className="text-sm text-slate-600 mt-1">Consulta el estado de tu solicitud sin iniciar sesión.</p>
            </div>
          </div>
          <form onSubmit={consultar} className="flex gap-2 min-w-0">
            <input className="form-input min-w-0" aria-label="Código de seguimiento" placeholder="Ej. TR-2026-48945" required pattern=".*\S.*"
              value={codigo} onChange={e => setCodigo(e.target.value)}/>
            <button className="btn-unsaac !px-5">Consultar</button>
          </form>
        </div>
      </section>
      <section id="catalogo" className="portal-ancho">
        <div className="catalogo-titulo">
          <div>
            <h2>Catálogo de procedimientos</h2>
            <p className="text-sm text-slate-600 mt-2">Texto Único de Procedimientos Administrativos (TUPA)</p>
          </div>
          <div role="group" aria-label="Filtrar por solicitante" className="catalogo-filtros">
            {Object.entries(filtros).map(([id,label]) => <button key={id} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{label}</button>)}
          </div>
        </div>
        {!usuario && <p className="text-sm text-slate-600 mb-4">¿Sin cuenta institucional? <button className="font-bold text-unsaac-red underline underline-offset-4" onClick={() => { setFiltro('publico'); setBusqueda(''); }}>Ver trámites para público general</button></p>}
        {fallo ? <div role="alert" className="py-8">No se pudo cargar el catálogo. <button className="btn-outline-unsaac" onClick={() => setIntento(i => i+1)}>Reintentar</button></div>
          : !lista ? <p role="status" className="py-8">Cargando procedimientos…</p> :
          <>
            <div className="flex flex-wrap items-center gap-3 mb-5 text-sm text-slate-600">
              <p role="status" className="break-words">{visibles.length === 1 ? '1 procedimiento' : visibles.length + ' procedimientos'}{busqueda.trim() && ' para «' + busqueda.trim() + '»'}</p>
              {(busqueda || filtro !== 'todos') && <button className="text-unsaac-red font-bold underline" onClick={() => { setFiltro('todos'); setBusqueda(''); }}>Limpiar filtros</button>}
            </div>
            {!visibles.length && <p className="py-10 text-center text-slate-600">Prueba con otro nombre, código o tipo de solicitante.</p>}
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
              {visibles.map(p => <ProcedimientoCard key={p.id_procedimiento} procedimiento={p}/>)}
            </div>
          </>}
      </section>
    </>
  );
}
