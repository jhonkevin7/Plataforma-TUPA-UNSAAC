import { Link } from 'react-router-dom';

const ICONS = {
  estudiante: 'fa-graduation-cap',
  docente: 'fa-chalkboard-user',
  publico: 'fa-globe',
  todos: 'fa-file-lines',
};

const RB_LABEL = { estudiante: 'ESTUDIANTE', docente: 'DOCENTE / ADM.', publico: 'PÚBLICO EN GENERAL', todos: 'TODOS' };

export default function ProcedimientoCard({ procedimiento }) {
  const { id_procedimiento, nombre, costo, plazo_dias, requisitos, rol_solicitante } = procedimiento;
  return (
    <article className="ficha">
      <div>
        <div className="flex items-start justify-between mb-3">
          <span className="text-xs tracking-wider font-bold text-slate-500">{procedimiento.codigo}</span>
          <span className={`rb rb-${rol_solicitante === 'publico' ? 'publico' : rol_solicitante}`}>
            <i aria-hidden="true" className={`mr-1 fa-solid ${ICONS[rol_solicitante] || ICONS.todos}`}></i> {RB_LABEL[rol_solicitante] || 'TODOS'}
          </span>
        </div>
        <h3 className="font-extrabold text-lg leading-snug mb-2 md:min-h-[3.1rem]">{nombre}</h3>
        <p className="text-sm text-slate-600">
          <i className="fa-regular fa-clock mr-1" aria-hidden="true"></i> {plazo_dias} {Number(plazo_dias) === 1 ? 'día hábil' : 'días hábiles'}
        </p>
        {requisitos?.length > 0 ? (
          <details className="my-4 border-t border-slate-200 pt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-slate-700 hover:text-unsaac-red">
              Ver requisitos ({requisitos.length})<span className="sr-only"> de {nombre}</span>
            </summary>
            <ol className="list-decimal pl-5 mt-3 space-y-3 text-slate-700">
              {[...requisitos].sort((a, b) => a.orden - b.orden).map(r => (
                <li key={r.id_requisito}>
                  {r.descripcion}
                  <span className="block text-xs text-slate-600 mt-1">
                    {({ documento: 'Documento', pago: 'Pago', declaracion: 'Declaración' })[r.tipo] || 'Requisito'}
                    {r.tipo === 'documento' && r.formato_aceptado && ` · ${r.formato_aceptado}`}
                    {r.obligatorio ? ' · Obligatorio' : ' · Opcional'}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        ) : <p className="my-3 text-sm">Sin requisitos publicados</p>}
      </div>
      <div className="flex items-center justify-between">
        <span className="font-extrabold text-lg">
          {Number(costo) > 0 ? `S/ ${Number(costo).toFixed(2)}` : 'Gratuito'}
        </span>
        <Link to={`/tramite/nuevo?procedimiento=${id_procedimiento}`} className="text-unsaac-red text-sm font-extrabold hover:underline">
          Iniciar trámite<span className="sr-only"> {nombre}</span> <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
