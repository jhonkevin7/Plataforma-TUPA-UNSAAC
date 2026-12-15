import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { id: 'estudiante', label: 'Estudiante', sub: 'UNSAAC', tag: 'SOLO TRÁMITES DE ESTUDIANTE', icon: 'fa-graduation-cap', color: 'border-unsaac-red bg-red-50 text-unsaac-red' },
  { id: 'docente', label: 'Docente / Adm.', sub: 'UNSAAC', tag: 'SOLO TRÁMITES DE DOCENTE', icon: 'fa-chalkboard-user', color: 'border-sky-500 bg-sky-50 text-sky-600' },
  { id: 'admin', label: 'Admin', sub: 'Dependencia', tag: 'PANEL DE GESTIÓN', icon: 'fa-shield-halved', color: 'border-violet-500 bg-violet-50 text-violet-600' },
];

export default function LoginModal({ open, onClose, onSuccess }) {
  const { login } = useAuth();
  const [rol, setRol] = useState('estudiante');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const usuario = await login(email, password, rol);
      onSuccess(usuario);
      setEmail(''); setPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo iniciar sesión. Verifica tus datos.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fadein" onClick={onClose}>
      <div className="bg-white rounded-3xl max-w-md w-full p-8 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition">
          <i className="fa-solid fa-xmark"></i>
        </button>

        <h3 className="text-xl font-extrabold mb-1">Iniciar Sesión</h3>
        <p className="text-sm text-slate-500 mb-5">Selecciona tu tipo de acceso. El sistema mostrará solo los trámites correspondientes a tu rol.</p>

        <div className="grid grid-cols-3 gap-2 mb-5">
          {ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRol(r.id)}
              className={`border-2 rounded-2xl p-3 text-center transition ${rol === r.id ? r.color : 'border-slate-200 text-slate-500'}`}
            >
              <i className={`fa-solid ${r.icon} text-lg mb-1.5 block`}></i>
              <div className="text-xs font-bold leading-tight">{r.label}</div>
              <div className="text-[10px] text-slate-400 mb-1">{r.sub}</div>
              <div className="text-[8px] font-extrabold uppercase tracking-wide">{r.tag}</div>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Correo institucional</label>
            <input type="email" required className="form-input" placeholder="tucorreo@unsaac.edu.pe"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Contraseña</label>
            <input type="password" required className="form-input" placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}

          <button type="submit" disabled={cargando} className="btn-unsaac w-full !py-3">
            {cargando ? 'Ingresando...' : (<><i className="fa-solid fa-right-to-bracket mr-2"></i>Ingresar</>)}
          </button>
        </form>

        <div className="text-center text-sm text-slate-500 mt-5 pt-4 border-t">
          ¿No tienes cuenta UNSAAC?{' '}
          <button onClick={onClose} className="text-unsaac-red font-bold hover:underline">
            Continúa como Público en General →
          </button>
        </div>

        {import.meta.env.DEV && <div className="mt-4 bg-slate-50 rounded-xl px-4 py-2.5 text-[11px] text-slate-500 leading-relaxed">
          <strong>Demo:</strong> estudiante a.garcia@unsaac.edu.pe · docente l.monzon@unsaac.edu.pe ·
          admin admin.sg@unsaac.edu.pe — contraseña: <strong>12345678</strong>
        </div>}
      </div>
    </div>
  );
}
