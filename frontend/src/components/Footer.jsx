export default function Footer() {
  return (
    <footer className="bg-[#0f172a] text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-2 gap-6 text-sm">
        <div>
          <div className="font-bold text-white mb-1">Universidad Nacional de San Antonio Abad del Cusco</div>
          <p className="text-slate-400">Comprometidos con la excelencia académica y la transformación digital.</p>
        </div>
        <div className="md:text-right text-slate-400">
          © {new Date().getFullYear()} Plataforma PLADDES · Todos los derechos reservados.
          <div className="mt-1">Sistema de Gestión TUPA v5.0</div>
        </div>
      </div>
    </footer>
  );
}
