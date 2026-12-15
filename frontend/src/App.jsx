import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoginModal from './components/LoginModal';
import Landing from './pages/Landing';
import Wizard from './pages/Wizard';
import Seguimiento from './pages/Seguimiento';
import MiPanel from './pages/MiPanel';
import PanelAdmin from './pages/admin/PanelAdmin';
import Status from './pages/Status';

function AppShell() {
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onOpenLogin={() => setLoginOpen(true)} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/tramite/nuevo" element={<Wizard onOpenLogin={() => setLoginOpen(true)} />} />
          <Route path="/seguimiento" element={<Seguimiento />} />
          <Route path="/mi-panel" element={<MiPanel />} />
          <Route path="/panel-admin" element={<PanelAdmin />} />
          <Route path="/status" element={<Status />} />
          <Route path="*" element={<div className="max-w-lg mx-auto px-6 py-24 text-center text-slate-500">Página no encontrada.</div>} />
        </Routes>
      </main>
      <Footer />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onSuccess={() => setLoginOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
