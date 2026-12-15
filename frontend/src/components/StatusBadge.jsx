const LABELS = {
  registrado: 'Registrado',
  en_revision: 'En Revisión',
  observado: 'Observado',
  aprobado: 'Aprobado',
  completado: 'Completado',
  archivado: 'Archivado',
};

export default function StatusBadge({ estado }) {
  return <span className={`badge-status st-${estado}`}>{LABELS[estado] || estado}</span>;
}
