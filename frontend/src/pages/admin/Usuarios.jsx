import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const ruta = '/admin/usuarios';
const roles = { estudiante: 'Estudiante', docente: 'Docente', admin: 'Administrador', superadmin: 'Superadministrador' };
const sedes = ['Cusco', 'Sicuani', 'Canas', 'Espinar', 'Puerto Maldonado', 'Santo Tomas', 'Andahuaylas'];
const normalizar = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ordenar = (a,b) => (a.apellidos + a.nombres).localeCompare(b.apellidos + b.nombres, 'es');

export default function Usuarios() {
  const { usuario, logout } = useAuth();
  const [lista, setLista] = useState(null);
  const [oficinas, setOficinas] = useState([]);
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState('');
  const [estado, setEstado] = useState('');
  const [form, setForm] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    const options = { signal: ctrl.signal };
    Promise.all([api.get(ruta, options), api.get('/admin/dependencias?todas=1', options)])
      .then(([u,d]) => { setLista(u.data); setOficinas(d.data); })
      .catch(() => { if (!ctrl.signal.aborted) setError('No se pudo cargar el directorio. Vuelve a abrir Usuarios.'); });
    return () => ctrl.abort();
  }, []);

  if (!lista) return <p role="status">{error || 'Cargando usuarios…'}</p>;
  const oficina = u => oficinas.find(d => d.id_dependencia === u.id_dependencia)?.nombre;
  const visibles = lista.filter(u => (!rol || u.rol === rol) && (!estado || u.activo === (estado === 'activo')) &&
    normalizar([u.nombres,u.apellidos,u.email,u.dni,u.codigo_univ,oficina(u)].join(' ')).includes(normalizar(texto)));

  function abrir(accion, cuenta = { rol: 'estudiante', sede: 'Cusco' }) {
    setForm(accion ? { ...cuenta, accion } : null);
    setError('');
    setAviso('');
  }

  function campo(nombre) {
    return { className: 'form-input', value: form[nombre] ?? '',
      onChange: e => setForm({ ...form, [nombre]: e.target.value }) };
  }

  const propia = form?.id_usuario === usuario.id_usuario;
  const clave = form?.accion === 'password' || form?.accion === 'crear';
  async function guardar(e) {
    e.preventDefault();
    if (clave && form.password !== form.confirmacion) return setError('Las contraseñas no coinciden.');
    setError('');
    setOcupado(true);
    try {
      const { accion, id_usuario, activo, password, confirmacion: _confirmacion, actual, ...datos } = form;
      const url = ruta + '/' + id_usuario;
      datos.id_dependencia = datos.rol === 'admin' ? Number(datos.id_dependencia) : null;
      let respuesta;
      if (accion === 'estado') respuesta = await api.patch(url + '/estado', { activo: !activo });
      if (accion === 'password') respuesta = await api.patch(url + '/password', { actual, password });
      if (accion === 'crear') respuesta = await api.post(ruta, { ...datos, password });
      if (accion === 'editar') respuesta = await api.put(url, datos);
      if (propia) return logout();
      const cuenta = respuesta.data;
      setLista([...lista.filter(u => u.id_usuario !== cuenta.id_usuario), cuenta].sort(ordenar));
      setTexto('');
      setEstado('');
      setRol('');
      abrir(null);
      setAviso(accion === 'password' ? 'Contraseña actualizada. Las sesiones anteriores ya no son válidas.'
        : 'Cuenta de ' + cuenta.nombres + ' ' + cuenta.apellidos + (cuenta.activo ? ' guardada y activa.' : ' guardada e inactiva.'));
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar la cuenta.');
    } finally { setOcupado(false); }
  }

  return <section className="card-glass p-5 sm:p-7 text-sm">
    <header className="flex flex-wrap justify-between gap-4 items-center mb-6">
      <div>
        <h2 className="font-extrabold text-xl">Usuarios y permisos</h2>
        <p className="mt-1 text-slate-600">{lista.filter(u => u.activo).length} cuentas activas de {lista.length}</p>
      </div>
      {!form && <button className="btn-unsaac" onClick={() => abrir('crear')}>+ Nuevo usuario</button>}
    </header>
    {aviso && <p role="status" className="mb-4 bg-emerald-50 text-emerald-800 rounded-xl p-3">{aviso}</p>}
    {form ? <form onSubmit={guardar} className="max-w-3xl space-y-5">
      <h3 className="font-bold text-base">
        {({ crear:'Crear cuenta', editar:'Editar cuenta', password:'Cambiar contraseña', estado:form.activo ? 'Desactivar cuenta' : 'Reactivar cuenta' })[form.accion]}
      </h3>
      {form.id_usuario && <p className="break-words">{form.nombres} {form.apellidos} · {form.email}</p>}
      {form.accion === 'estado' && <p>¿Confirmas el cambio? El historial de trámites se conservará.</p>}
      {['editar','crear'].includes(form.accion) && <div className="grid sm:grid-cols-2 gap-4">
        <label>Nombres<input {...campo('nombres')} required maxLength={100}/></label>
        <label>Apellidos<input {...campo('apellidos')} required maxLength={100}/></label>
        <label>Correo institucional<input {...campo('email')} required type="email" maxLength={150} placeholder="nombre@unsaac.edu.pe"/></label>
        <label>DNI (opcional)<input {...campo('dni')} inputMode="numeric" maxLength={8} pattern="[0-9]{8}"/></label>
        <label>Teléfono (opcional)<input {...campo('telefono')} inputMode="numeric" maxLength={9} pattern="[0-9]{9}"/></label>
        <label>Código universitario (opcional)<input {...campo('codigo_univ')} maxLength={20}/></label>
        <label>Sede<select {...campo('sede')} required>{sedes.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Rol<select {...campo('rol')} required>{Object.entries(roles).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {form.rol === 'admin' && <label>Dependencia responsable<select {...campo('id_dependencia')} required>
          <option value="">Seleccionar oficina…</option>
          {oficinas.filter(d => d.activa).map(d => <option key={d.id_dependencia} value={d.id_dependencia}>{d.nombre}</option>)}
        </select></label>}
        {form.rol === 'superadmin' && <p className="sm:col-span-2 bg-amber-50 text-amber-900 p-3 rounded-lg">Este rol permite administrar todas las cuentas y modificar el catálogo institucional.</p>}
      </div>}
      {clave && <div className="grid sm:grid-cols-2 gap-4">
        {propia && <label className="sm:col-span-2">Contraseña actual<input {...campo('actual')} required type="password" autoComplete="current-password"/></label>}
        <label>Nueva contraseña<input {...campo('password')} required type="password" autoComplete="new-password" minLength={10} maxLength={72}/></label>
        <label>Confirmar contraseña<input {...campo('confirmacion')} required type="password" autoComplete="new-password" minLength={10} maxLength={72}/></label>
        <p className="text-slate-600 sm:col-span-2">Mínimo 10 caracteres y máximo 72 bytes.</p>
      </div>}
      {form.id_usuario && <p className="text-slate-600">{propia ? 'Al guardar se cerrará tu sesión.' : 'La persona deberá volver a iniciar sesión después del cambio.'}</p>}
      {error && <p role="alert" className="rounded-lg p-3 bg-red-50 text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="btn-unsaac" disabled={ocupado}>{ocupado ? 'Guardando…' : form.accion === 'estado' ? 'Confirmar' : 'Guardar'}</button>
        <button type="button" className="btn-outline-unsaac" disabled={ocupado} onClick={() => abrir(null)}>Cancelar</button>
      </div>
    </form> : <>
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <input className="form-input" type="search" aria-label="Buscar usuario" placeholder="Nombre, correo, DNI, código u oficina" value={texto} onChange={e => setTexto(e.target.value)}/>
        <select className="form-input md:!w-60" aria-label="Filtrar rol" value={rol} onChange={e => setRol(e.target.value)}>
          <option value="">Todos los roles</option>{Object.entries(roles).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="form-input md:!w-52" aria-label="Filtrar estado" value={estado} onChange={e => setEstado(e.target.value)}>
          <option value="">Todos los estados</option><option value="activo">Activas</option><option value="inactivo">Inactivas</option>
        </select>
      </div>
      {!visibles.length && <p role="status">No se encontraron usuarios.</p>}
      {visibles.map(u => <article key={u.id_usuario} className="border-t py-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="min-w-0 break-words flex-1 basis-64">
          <h3 className="font-bold text-base">{u.nombres} {u.apellidos}{u.id_usuario === usuario.id_usuario && ' (tu cuenta)'}</h3>
          <p className="text-slate-600">{u.email}</p>
          <p className="mt-1">{[roles[u.rol], u.sede, oficina(u)].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex gap-4 flex-wrap items-center">
          <span className={'rounded-full text-xs font-bold px-3 py-1 ' + (u.activo ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700')}>{u.activo ? 'Activa' : 'Inactiva'}</span>
          {u.id_usuario !== usuario.id_usuario && <>
            <button className="font-bold text-unsaac-red" onClick={() => abrir('editar',u)}>Editar<span className="sr-only"> {u.email}</span></button>
            <button className="underline" onClick={() => abrir('estado',u)}>{u.activo ? 'Desactivar' : 'Reactivar'}<span className="sr-only"> {u.email}</span></button>
          </>}
          <button className="underline" onClick={() => abrir('password',u)}>Cambiar contraseña<span className="sr-only"> {u.email}</span></button>
        </div>
      </article>)}
    </>}
  </section>;
}
