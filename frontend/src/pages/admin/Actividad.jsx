import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import DonutChart from '../../components/DonutChart';
import BarChart from '../../components/BarChart';

const estados = { registrado:'Registrado', en_revision:'En revisión', observado:'Observado', aprobado:'Aprobado', completado:'Completado', archivado:'Archivado' };
const bandeja = '?vista=bandeja';
const porPagina = 8;
const fecha = new Intl.DateTimeFormat('es-PE',{ day:'2-digit', month:'short', year:'numeric', timeZone:'America/Lima' });

export default function Actividad({ vista }) {
  const [params,setParams] = useSearchParams();
  const estado = Object.hasOwn(estados,params.get('estado')) ? params.get('estado') : '';
  const [busqueda,setBusqueda] = useState('');
  const [pagina,setPagina] = useState(1);
  const [datos,setDatos] = useState(null);
  const [aviso,setAviso] = useState('');
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  const [descargando,setDescargando] = useState('');
  const [actual,setActual] = useState(null);
  const resumen = vista === 'resumen';
  const reportes = vista === 'reportes';

  useEffect(() => {
    const ctrl = new AbortController();
    const opciones = { signal:ctrl.signal };
    setError('');
    setDatos(null);
    Promise.all([
      reportes ? null : api.get('/admin/expedientes', opciones),
      vista === 'bandeja' ? null : api.get('/reportes/estadisticas', opciones),
    ]).then(([exp,stats]) => {
      if (!ctrl.signal.aborted) setDatos({ lista:exp?.data || [], stats:stats?.data });
    }).catch(err => {
      if (!ctrl.signal.aborted) setError(err.response?.data?.error || 'No se pudo cargar la información.');
    });
    return () => ctrl.abort();
  }, [vista,revision]);

  useEffect(() => { setPagina(1); },[estado, busqueda]);

  async function descargar(tipo) {
    setAviso('');
    setDescargando(tipo);
    try {
      const { data } = await api.get('/reportes/exportar/' + tipo, { responseType:'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(data);
      link.download = 'reporte_pladdes.' + (tipo === 'excel' ? 'xlsx' : 'pdf');
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setAviso('No se pudo descargar el reporte. Inténtalo nuevamente.');
    } finally { setDescargando(''); }
  }

  if (error) return <div role="alert" className="panel-box">{error} <button className="btn-outline-unsaac" onClick={() => setRevision(r=>r+1)}>Reintentar</button></div>;
  if (!datos) return <div role="status" className="panel-box">Cargando actividad…</div>;
  const { lista, stats } = datos;
  const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const visibles = resumen ? lista.slice(0,5) : lista.filter(e => (!estado || estado === e.estado) &&
    normalizar([e.codigo_seguimiento,e.interesado_nombres,e.procedimiento?.nombre,e.dependenciaActual?.nombre].join(' ')).includes(normalizar(busqueda)));
  const paginas = Math.max(1,Math.ceil(visibles.length/porPagina));
  const num = Math.min(paginas,pagina);
  const filas = visibles.slice((num-1)*porPagina,num*porPagina);
  const indicadores = stats && [
    ['Total de expedientes',stats.total,'fa-layer-group',''],
    ['Pendientes',stats.pendientes,'fa-clock','registrado'],
    ['En revisión',stats.enRevision,'fa-magnifying-glass','en_revision'],
    ['Observados',stats.observados,'fa-circle-exclamation','observado'],
  ];
  return <div className="admin-actividad">
    {aviso && <p className="panel-box" role="status">{aviso}</p>}
    {stats && <>
      <div className="admin-metricas">
        {indicadores.map(([label,valor,icon,filtro]) => <Link key={label} to={bandeja + (filtro ? '&estado=' + filtro : '')}>
          <i className={'fa-solid ' + icon} aria-hidden="true"/>
          <span>{label}</span><strong>{valor}</strong>
          <i className="fa-solid fa-arrow-right" aria-hidden="true"/>
        </Link>)}
      </div>
      {reportes && <div className="panel-box admin-export">
        <div><h2>Tiempo medio de atención</h2><p>{stats.completados ? stats.diasPromedio + ' días · Solo expedientes completados' : 'Sin expedientes completados'}</p></div>
        <div className="flex gap-2 flex-wrap">
          {['pdf','excel'].map(tipo => <button key={tipo} className={tipo === 'pdf' ? 'btn-outline-unsaac' : 'btn-unsaac'} disabled={!!descargando} onClick={() => descargar(tipo)}>
            {descargando === tipo ? 'Preparando…' : 'Exportar ' + (tipo === 'pdf' ? 'PDF' : 'Excel')}
          </button>)}
        </div>
      </div>}
      <div className="admin-graficos">
        <section className="panel-box">
          <h2>Distribución por estado</h2>
          <DonutChart total={stats.total} data={{ Registrados:stats.pendientes, 'En revisión':stats.enRevision, Observados:stats.observados, Aprobados:stats.aprobados, Completados:stats.completados, Archivados:stats.archivados }}/>
        </section>
        <section className="panel-box">
          <h2>Expedientes por sección</h2>
          {stats.total ? <BarChart data={stats.porTipo}/> : <Vacio texto="Las secciones aparecerán al recibir solicitudes."/>}
        </section>
      </div>
      {reportes && <section className="panel-box"><h2>Expedientes por dependencia</h2>
        {stats.total ? <BarChart data={stats.porDependencia}/> : <Vacio texto="Sin expedientes por dependencia."/>}
      </section>}
    </>}
    {!reportes && <section className="panel-box admin-bandeja">
      {resumen ? <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <h2>Últimos expedientes</h2><Link to={bandeja} className="font-bold text-sm text-unsaac-red">Ver bandeja →</Link>
      </div> : <>
        <div className="admin-filtros">
          <input type="search" className="form-input" placeholder="Código o interesado" aria-label="Buscar por código, interesado, trámite u oficina" value={busqueda} onChange={e => setBusqueda(e.target.value)}/>
          <select className="form-input" aria-label="Estado del expediente" value={estado} onChange={e => setParams({ vista, estado:e.target.value })}>
            <option value="">Todos los estados</option>
            {Object.entries(estados).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="btn-outline-unsaac" onClick={() => { setAviso(''); setRevision(r=>r+1); }}>Actualizar</button>
        </div>
        <p className="my-4 text-sm text-slate-600" role="status">{visibles.length} de {lista.length} {lista.length === 1 ? 'expediente' : 'expedientes'}
          {(estado || busqueda) && <button className="ml-3 underline text-unsaac-red" onClick={() => { setBusqueda(''); setParams({vista}); }}>Limpiar filtros</button>}
        </p>
      </>}
      {!filas.length ? <Vacio texto={lista.length ? 'No hay coincidencias para estos filtros.' : 'Aún no hay expedientes asignados.'}/> :
        <table>
          <thead><tr>{['Expediente','Interesado','Ingreso','Estado','Acción'].map(t => <th key={t} scope="col">{t}</th>)}</tr></thead>
          <tbody>{filas.map(e => <tr key={e.id_tramite}>
            <td><strong>{e.codigo_seguimiento}</strong><small>{e.procedimiento?.nombre || e.asunto}</small></td>
            <td>{e.interesado_nombres}</td>
            <td>{fecha.format(new Date(e.fecha_registro))}</td>
            <td><StatusBadge estado={e.estado}/></td>
            <td><button className="font-bold text-unsaac-red hover:underline" onClick={() => setActual(e)}>Gestionar<span className="sr-only"> {e.codigo_seguimiento}</span> →</button></td>
          </tr>)}</tbody>
        </table>}
      {!resumen && paginas > 1 && <div className="admin-paginas">
        <button disabled={num === 1} onClick={() => setPagina(num-1)}>Anterior</button>
        <span>Página {num} de {paginas}</span>
        <button disabled={num === paginas} onClick={() => setPagina(num+1)}>Siguiente</button>
      </div>}
    </section>}
    {actual && <Gestion expediente={actual} cerrar={() => setActual(null)} listo={mensaje => {
      setActual(null); setAviso(mensaje); setRevision(r=>r+1);
    }}/>}
  </div>;
}

function Vacio({ texto }) {
  return <div className="admin-vacio"><i className="fa-regular fa-folder-open" aria-hidden="true"/>{texto}</div>;
}

function Gestion({ expediente, cerrar, listo }) {
  const dialogo = useRef(null);
  const [estado,setEstado] = useState('');
  const [comentario,setComentario] = useState('');
  const [error,setError] = useState('');
  const [ocupado,setOcupado] = useState(false);

  useEffect(() => {
    const dialog = dialogo.current;
    dialog.showModal();
    return () => dialog.close();
  },[]);

  async function enviar(e) {
    e.preventDefault();
    setOcupado(true);
    try {
      await api.patch('/admin/expedientes/' + expediente.id_tramite + '/estado', { estado_nuevo:estado, comentario });
      listo(expediente.codigo_seguimiento + ' · Estado actualizado a ' + estados[estado] + '.');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar el expediente.');
      setOcupado(false);
    }
  }

  return <dialog className="admin-dialog" ref={dialogo} aria-labelledby="exp-titulo" onCancel={e => { e.preventDefault(); if (!ocupado) cerrar(); }}>
    <form onSubmit={enviar} className="space-y-4">
      <h2 id="exp-titulo" className="font-extrabold text-xl">{expediente.codigo_seguimiento}</h2>
      <StatusBadge estado={expediente.estado}/>
      <p className="text-sm">{expediente.interesado_nombres} · {expediente.procedimiento?.nombre}<br/>{expediente.dependenciaActual?.nombre}</p>
      <label className="block text-sm font-semibold">Nuevo estado
        <select className="form-input mt-2" required value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Selecciona un estado</option>
          {Object.entries(estados).filter(([k]) => k !== 'registrado' && k !== expediente.estado).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">Comentario para el interesado (opcional)
        <textarea className="form-input mt-2" rows={3} value={comentario} onChange={e => setComentario(e.target.value)}/>
      </label>
      <p className="text-xs text-slate-600">Al guardar se intentará notificar al interesado por correo.</p>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-3"><button disabled={ocupado} className="btn-unsaac">{ocupado ? 'Guardando…' : 'Guardar cambio'}</button>
        <button type="button" disabled={ocupado} className="btn-outline-unsaac" onClick={cerrar}>Cancelar</button></div>
    </form>
  </dialog>;
}
