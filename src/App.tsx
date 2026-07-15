import React, { useState, useEffect } from 'react';
import { Briefcase, UserCheck, ShieldAlert, LogOut, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CandidateForm from './components/CandidateForm';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';
import AngolaFlag from './components/AngolaFlag';

type ViewMode = 'candidate' | 'recruiter';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('candidate');
  const [token, setToken] = useState<string | null>(null);

  // Load admin token from localStorage on mount for persistent sessions
  useEffect(() => {
    const savedToken = localStorage.getItem('recruiter_token');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  const handleLoginSuccess = (newToken: string) => {
    setToken(newToken);
    localStorage.setItem('recruiter_token', newToken);
    setViewMode('recruiter'); // Redirect to recruiter panel upon success
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('recruiter_token');
    setViewMode('candidate'); // Redirect to candidate view upon logout
  };

  return (
    <div className="min-h-screen bg-slate-50/40 flex flex-col font-sans">
      {/* Dynamic Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 backdrop-blur-md bg-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo and branding */}
          <div 
            onClick={() => setViewMode('candidate')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/10 group-hover:scale-105 transition-transform">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-800 tracking-tight text-sm md:text-base block">
                  Educação do Bié
                </span>
                <AngolaFlag className="w-5 h-3.5 shadow-sm rounded-sm" />
              </div>
              <span className="text-[10px] text-indigo-600 font-bold tracking-wider uppercase block -mt-0.5">
                Concurso Público
              </span>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-2.5">
            {/* View candidate form button */}
            <button
              id="nav-candidate-btn"
              onClick={() => setViewMode('candidate')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'candidate'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              Candidatar-me
            </button>

            {/* Recruiter portal toggle */}
            {token ? (
              <div className="flex items-center gap-2">
                <button
                  id="nav-recruiter-btn-active"
                  onClick={() => setViewMode('recruiter')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'recruiter'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Painel Recrutador</span>
                </button>
              </div>
            ) : (
              <button
                id="nav-recruiter-btn-login"
                onClick={() => setViewMode('recruiter')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'recruiter'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Área do Recrutador</span>
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {viewMode === 'candidate' ? (
            <motion.div
              key="candidate-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <CandidateForm onSuccess={() => setViewMode('candidate')} />
            </motion.div>
          ) : (
            <motion.div
              key="recruiter-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {token ? (
                <AdminPanel token={token} onLogout={handleLogout} />
              ) : (
                <Login onLoginSuccess={handleLoginSuccess} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Beautiful cohesive Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 shrink-0 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span>© 2026 Concurso da Educação do BI. Desenvolvido com</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>para Recrutamento Eficiente.</span>
          </div>
          <div className="flex items-center gap-4 font-semibold text-slate-500">
            <span className="cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => setViewMode('candidate')}>Candidaturas</span>
            <span>•</span>
            <span className="cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => setViewMode('recruiter')}>Painel Administrativo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
