import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Adjuntos, Constancia, Ficha, Revision } from './SolicitudDetalle';
import './solicitud.css';

const pasos = ['Tus datos', 'Trámite', 'Documentos', 'Confirmación'];
const titulos = ['Datos del solicitante', 'Elige tu trámite', 'Adjunta tus documentos', 'Revisa tu solicitud'];
const perfiles = { estudiante:'Estudiante', docente:'Docente', publico:'Público general' };
const campos = [
  ['nombres','Nombres y apellidos','Como figuran en tu DNI',200,'text','name'],
  ['dni','DNI','8 dígitos',8,'text','off'],
  ['email','Correo electrónico','nombre@ejemplo.com',150,'email','email'],
  ['telefono','Celular','9 dígitos',9,'tel','tel-national'],
];

export default function Wizard({ onOpenLogin }) {
  const { usuario } = useAuth();
  const [params] = useSearchParams();
  const id = params.get('procedimiento');
  return <Solicitud key={(usuario?.id_usuario ?? 'publico') + '-' + id} id={id} onOpenLogin={onOpenLogin} usuario={usuario}/>;
}

function Solicitud({ onOpenLogin, usuario, id }) {
  const rol = usuario?.rol || 'publico';
  const [paso,setPaso] = useState(1);
  const [lista,setLista] = useState(null);
  const [elegido,setElegido] = useState(id || '');
  const [archivos,setArchivos] = useState({});
  const [error,setError] = useState('');
  const [enviando,setEnviando] = useState(false);
  const [resultado,setResultado] = useState(null);
  const [aceptado,setAceptado] = useState(false);
  const [form,setForm] = useState({
    nombres: usuario ? usuario.nombres + ' ' + usuario.apellidos : '',
    dni: usuario?.dni || '', email: usuario?.email || '', telefono:'',
    clave_pago:'', observaciones:'',
  });
  const titulo = useRef(null);
  const alerta = useRef(null);
  const bloqueo = useRef(false);
  const proc = lista?.find(p => String(p.id_procedimiento) === elegido);
  const documentos = (proc?.requisitos || []).filter(r => r.tipo === 'documento').sort((a,b) => a.orden-b.orden);

  useEffect(() => {
    if (!perfiles[rol]) return;
    const ctrl = new AbortController();
    api.get('/procedimientos', { signal:ctrl.signal, params:{rol} })
      .then(({data}) => setLista(data))
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setError('No se pudo consultar el catálogo. Actualiza la página para volver a intentar.');
          setLista([]);
        }
      });
    return () => ctrl.abort();
  },[rol]);

  useEffect(() => {
    window.scrollTo(0,0);
    titulo.current?.focus({ preventScroll:true });
  },[paso,resultado,lista]);

  useEffect(() => {
    if (error) alerta.current?.focus();
  },[error]);

  function cambiar(campo,valor) {
    setError('');
    if (campo === 'dni' || campo === 'telefono') valor = valor.replace(/\D/g,'');
    setForm(prev => ({ ...prev, [campo]:valor }));
  }

  function seleccionar(valor) {
    if (valor === elegido) return;
    setElegido(valor);
    setArchivos({});
    setForm(prev => ({ ...prev, clave_pago:'', observaciones:'' }));
    setError('');
  }

  function ir(n) {
    if (bloqueo.current) return;
    setAceptado(false);
    setError('');
    setPaso(n);
  }

  async function continuar(e) {
    e.preventDefault();
    if (bloqueo.current) return;
    if (paso === 1) {
      if (!form.nombres.trim()) return setError('Ingresa tus nombres y apellidos.');
      if (!/^\d{8}$/.test(form.dni)) return setError('El DNI debe tener 8 dígitos.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Revisa tu correo electrónico.');
      if (!/^\d{9}$/.test(form.telefono)) return setError('El celular debe tener 9 dígitos.');
      return ir(2);
    }
    if (!proc) return setError('Selecciona un procedimiento del catálogo.');
    if (paso === 2) return ir(3);
    const pendiente = documentos.find(r => r.obligatorio && !archivos[r.id_requisito]);
    if (pendiente) return setError('Falta el documento obligatorio «' + pendiente.descripcion + '».');
    if (Number(proc.costo) > 0 && !form.clave_pago.trim()) return setError('Ingresa la clave de pago.');
    if (paso === 3) return ir(4);
    if (!aceptado) return setError('Acepta la declaración jurada antes de enviar.');
    bloqueo.current = true;
    setEnviando(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('id_procedimiento',elegido);
      for (const [campo,valor] of Object.entries(form)) fd.append(campo,valor.trim());
      fd.append('declaracion_jurada','true');
      for (const [clave,archivo] of Object.entries(archivos)) {
        fd.append('requisito_ids',clave);
        fd.append('documentos',archivo);
      }
      const {data} = await api.post('/tramites',fd);
      setResultado(data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo confirmar el registro. Revisa tu correo antes de volver a enviar.');
    } finally {
      bloqueo.current = false;
      setEnviando(false);
    }
  }

  if (perfiles[rol] && !lista) return <p className="p-12 text-center" role="status">Consultando catálogo…</p>;
  if (!perfiles[rol] || !lista?.length || (id && !proc)) return (
    <section className="sol-aviso card-glass">
      <h1 className="font-extrabold text-2xl">Solicitud de trámite</h1>
      <p className="my-5" role="status">{error || (!perfiles[rol]
        ? 'Para presentar solicitudes utiliza una cuenta de solicitante o el acceso público.'
        : 'Este trámite no está disponible para tu perfil o dejó de estar vigente. Los trámites de estudiantes y docentes requieren la cuenta correspondiente.')}</p>
      <div className="flex gap-3 flex-wrap">
        {!usuario && !error && <button className="btn-unsaac" onClick={onOpenLogin}>Iniciar sesión</button>}
        <Link className="btn-outline-unsaac" to="/#catalogo">Volver al catálogo</Link>
      </div>
    </section>
  );
  if (resultado) return <Constancia resultado={resultado} proc={proc}/>;

  return <div className="sol">
    <Link className="text-sm font-bold text-unsaac-red hover:underline" to="/#catalogo">← Volver al catálogo</Link>
    <header className="sol-titulo">
      <h1>Nueva solicitud</h1>
      <span><i aria-hidden="true" className="fa-regular fa-user"/> {perfiles[rol]}</span>
    </header>
    <ol className="sol-pasos" aria-label="Progreso de la solicitud">
      {pasos.map((label,i) => <li key={label} data-hecho={paso > i+1} aria-current={paso === i+1 ? 'step' : undefined}>
        <span>{paso > i+1 ? '✓' : i+1}</span>{label}
      </li>)}
    </ol>
    <div className="sol-layout">
      <form className="sol-form" onSubmit={continuar} noValidate>
        <p className="sol-indice">Paso {paso} de 4</p>
        <h2 ref={titulo} tabIndex={-1}>{titulos[paso-1]}</h2>
        <fieldset disabled={enviando} className="min-w-0">
          {paso === 1 && <>
            <p className="sol-ayuda">Completa todos los campos. Usaremos tu correo para enviarte las novedades del trámite.</p>
            <div className="sol-campos">
              {campos.map(([campo,label,placeholder,max,type,auto]) =>
                <label key={campo}>{label}
                  <input required className="form-input" type={type} autoComplete={auto} maxLength={max}
                    inputMode={['dni','telefono'].includes(campo) ? 'numeric' : undefined}
                    value={form[campo]} placeholder={placeholder} disabled={campo === 'email' && !!usuario}
                    onChange={e => cambiar(campo,e.target.value)}/>
                </label>)}
            </div>
          </>}
          {paso === 2 && <>
            <p className="sol-ayuda">Confirma el procedimiento seleccionado o elige otro disponible para tu perfil.</p>
            {(Object.keys(archivos).length > 0 || form.clave_pago || form.observaciones) &&
              <p className="mb-4 text-sm text-amber-900">Si cambias de trámite se quitarán los adjuntos, la clave de pago y las observaciones.</p>}
            <div className="sol-opciones">
              {lista.map(p => <label key={p.id_procedimiento} data-elegido={proc === p}>
                <input type="radio" name="procedimiento" checked={proc === p} onChange={() => seleccionar(String(p.id_procedimiento))}/>
                <span>{p.nombre}<small>{p.codigo} · {p.plazo_dias} {p.plazo_dias === 1 ? 'día hábil' : 'días hábiles'}</small></span>
                <strong>{Number(p.costo) ? 'S/ ' + Number(p.costo).toFixed(2) : 'Gratuito'}</strong>
              </label>)}
            </div>
          </>}
          {paso === 3 && <Adjuntos {...{ documentos,archivos,setArchivos,form,cambiar,proc,setError }}/>}
          {paso === 4 && <Revision {...{ form,proc,documentos,archivos,ir,aceptado }} aceptar={v => { setAceptado(v); setError(''); }}/>}
          {error && <p className="sol-error" role="alert" ref={alerta} tabIndex={-1}>{error}</p>}
          <div className="sol-acciones">
            {paso > 1 && <button type="button" className="btn-outline-unsaac" onClick={() => ir(paso-1)}>← Atrás</button>}
            <button type="submit" className="btn-unsaac ml-auto">{enviando ? 'Registrando…' : ['Continuar →','Continuar →','Revisar solicitud →','Enviar solicitud'][paso-1]}</button>
          </div>
        </fieldset>
      </form>
      <Ficha {...{ proc,documentos,archivos }}/>
    </div>
  </div>;
}
