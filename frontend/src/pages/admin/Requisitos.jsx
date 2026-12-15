import { useState } from 'react';
import api from '../../api/axios';

const formatos = ['PDF', 'JPG', 'JPEG', 'PNG', 'DOC', 'DOCX', 'XLS', 'XLSX', 'ZIP', 'RAR'];

export default function Requisitos({ procedimiento, cancelar, guardar }) {
  const originales = procedimiento.requisitos.filter(r => r.tipo === 'documento')
    .sort((a,b) => a.orden - b.orden || a.id_requisito - b.id_requisito);
  const [lista, setLista] = useState(originales);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const retirados = originales.filter(r => !lista.some(d => d.id_requisito === r.id_requisito));
  const actualizar = (i, datos) => setLista(lista.map((r,j) => i === j ? { ...r, ...datos } : r));

  function mover(i, paso) {
    const copia = [...lista];
    copia.splice(i + paso, 0, copia.splice(i, 1)[0]);
    setLista(copia);
  }

  async function enviar(e) {
    e.preventDefault();
    if (!lista.some(r => r.obligatorio)) return setError('Selecciona al menos un documento obligatorio.');
    if (lista.some(r => !r.formato_aceptado)) return setError('Elige al menos un formato por documento.');
    setOcupado(true);
    setError('');
    try {
      const { data } = await api.put('/admin/procedimientos/' + procedimiento.id_procedimiento + '/requisitos',
        { originales, requisitos: lista });
      guardar(data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudieron guardar los requisitos.');
    } finally { setOcupado(false); }
  }

  return <form onSubmit={enviar} className="max-w-4xl">
    <h3 className="font-bold text-lg">{procedimiento.codigo} · {procedimiento.nombre}</h3>
    <p className="text-slate-600 mt-1 mb-4">Documentos solicitados ({lista.length}/10). El orden de esta lista se mostrará en la solicitud.</p>
    <fieldset disabled={ocupado} className="space-y-4 min-w-0">
      {lista.map((r,i) => {
        const seleccion = (r.formato_aceptado || '').split(',').filter(Boolean);
        return <div key={r.id_requisito ?? r.uid} className="rounded-xl border p-4 space-y-3">
          <div className="flex flex-wrap gap-4 items-center">
            <strong className="mr-auto">Documento {i+1}</strong>
            <button type="button" disabled={!i} className="disabled:opacity-40" onClick={() => mover(i,-1)}>↑ Subir</button>
            <button type="button" disabled={i === lista.length-1} className="disabled:opacity-40" onClick={() => mover(i,1)}>↓ Bajar</button>
            <button type="button" disabled={lista.length === 1} className="text-unsaac-red font-bold disabled:opacity-40" onClick={() => setLista(lista.filter(d => d !== r))}>Quitar</button>
          </div>
          <label className="block">Descripción<input required maxLength={300} className="form-input" value={r.descripcion}
            onChange={e => actualizar(i, { descripcion:e.target.value })}/></label>
          <fieldset className="flex flex-wrap gap-3">
            <legend className="mb-2 text-slate-600">Formatos aceptados</legend>
            {formatos.map(f => <label key={f}><input type="checkbox" checked={seleccion.includes(f)}
              onChange={e => actualizar(i, { formato_aceptado: (e.target.checked ? [...seleccion,f] : seleccion.filter(v => v !== f)).join(',') })}/> {f}</label>)}
          </fieldset>
          <label className="block font-semibold"><input type="checkbox" checked={r.obligatorio} onChange={e => actualizar(i,{ obligatorio:e.target.checked })}/> Obligatorio</label>
        </div>;
      })}
      <button type="button" disabled={lista.length >= 10} className="btn-outline-unsaac disabled:opacity-50"
        onClick={() => setLista([...lista, { uid:crypto.randomUUID(), descripcion:'', formato_aceptado:'PDF', obligatorio:true }])}>+ Agregar documento</button>
      {retirados.length > 0 && <p className="text-amber-900">Al guardar se eliminarán los requisitos sin adjuntos que quitaste: {retirados.map(r => r.descripcion).join(', ')}.</p>}
      {error && <p className="text-red-800 bg-red-50 p-3 rounded-lg" role="alert">{error}</p>}
      <div className="flex gap-3 flex-wrap">
        <button className="btn-unsaac">{ocupado ? 'Guardando…' : 'Guardar requisitos'}</button>
        <button type="button" className="btn-outline-unsaac" onClick={cancelar}>Cancelar</button>
      </div>
    </fieldset>
  </form>;
}
