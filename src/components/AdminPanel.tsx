import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, CheckCircle2, Clock, Eye, AlertTriangle, 
  Search, Filter, LogOut, ChevronRight, X, ExternalLink, 
  FileDown, MessageSquare, Briefcase, Award, Phone, Mail, 
  Linkedin, Globe, Calendar, RotateCcw, AlertCircle,
  FileText, MapPin, Trash2, Share2, Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ApplicationSummary, Application, ApplicationStatus, Statistics } from '../types';
import AngolaFlag from './AngolaFlag';

interface AdminPanelProps {
  token: string;
  onLogout: () => void;
}

export default function AdminPanel({ token, onLogout }: AdminPanelProps) {
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterClassLevel, setFilterClassLevel] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCourse, setFilterCourse] = useState('');

  // Report Export State
  const [reportType, setReportType] = useState<'all' | 'accepted' | 'rejected' | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  // Editing state
  const [recruiterNotes, setRecruiterNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  // Load all applications summary
  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/applications', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setApplications(data);
      } else {
        const errData = await response.json();
        setError(errData.error || 'Falha ao carregar candidaturas.');
      }
    } catch (err) {
      setError('Erro de ligação ao servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [token]);

  // Load single application details
  const handleSelectApplication = async (id: string) => {
    setDetailsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/applications/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedApp(data);
        setRecruiterNotes(data.recruiterNotes || '');
      } else {
        alert('Não foi possível carregar os detalhes da candidatura.');
      }
    } catch (err) {
      alert('Erro ao ligar ao servidor.');
    } finally {
      setDetailsLoading(false);
    }
  };

  // Update application status
  const handleUpdateStatus = async (status: ApplicationStatus) => {
    if (!selectedApp) return;
    setUpdatingStatus(status);

    try {
      const response = await fetch(`/api/applications/${selectedApp.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        // Update local detail state
        setSelectedApp(prev => prev ? { ...prev, status } : null);
        
        // Update local list state
        setApplications(prev => prev.map(app => 
          app.id === selectedApp.id ? { ...app, status } : app
        ));
      } else {
        alert('Falha ao atualizar estado.');
      }
    } catch (err) {
      alert('Erro ao atualizar estado.');
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Update recruiter private notes
  const handleSaveNotes = async () => {
    if (!selectedApp) return;

    try {
      const response = await fetch(`/api/applications/${selectedApp.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ recruiterNotes })
      });

      if (response.ok) {
        setSelectedApp(prev => prev ? { ...prev, recruiterNotes } : null);
        
        // Update list status notes as well if in state
        setApplications(prev => prev.map(app => 
          app.id === selectedApp.id ? { ...app, recruiterNotes } : app
        ));
        
        alert('Notas guardadas com sucesso!');
      } else {
        alert('Falha ao guardar notas.');
      }
    } catch (err) {
      alert('Erro de ligação ao guardar notas.');
    }
  };

  // Clear all applications & statistics
  const handleClearAllApplications = async () => {
    if (!window.confirm('Tem a certeza de que deseja eliminar TODAS as candidaturas permanentemente e zerar as estatísticas? Esta ação não pode ser desfeita.')) {
      return;
    }
    
    try {
      const response = await fetch('/api/applications', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        alert('Todas as candidaturas foram excluídas e as estatísticas foram zeradas com sucesso!');
        setApplications([]);
        setSelectedApp(null);
      } else {
        const errData = await response.json();
        alert(errData.error || 'Falha ao zerar candidaturas.');
      }
    } catch (err) {
      alert('Erro de ligação ao servidor.');
    }
  };

  // Export Report PDF
  const handleExportReportPDF = async (type: 'all' | 'accepted' | 'rejected') => {
    setReportType(type);
    setIsExporting(true);
    
    try {
      // Allow state update and render delay
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      const element = reportRef.current;
      if (!element) {
        throw new Error('Elemento de relatório não encontrado');
      }
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = 210;
      const pdfHeight = 297;
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      
      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = type === 'accepted' ? `Candidatos_Aceites_${dateStr}.pdf` :
                       type === 'rejected' ? `Candidatos_Rejeitados_${dateStr}.pdf` :
                       `Lista_Geral_Candidatos_${dateStr}.pdf`;
                       
      pdf.save(filename);
    } catch (err) {
      console.error('Error generating report PDF:', err);
      alert('Erro ao gerar o relatório em PDF. Por favor, tente novamente.');
    } finally {
      setIsExporting(false);
      setReportType(null);
    }
  };

  // Calculate Statistics
  const getStatistics = (): Statistics => {
    const stats: Statistics = {
      total: applications.length,
      pending: 0,
      inReview: 0,
      accepted: 0,
      rejected: 0,
      byCategory: {},
      byClassLevel: {},
      byDate: {}
    };

    applications.forEach(app => {
      // Status Count
      if (app.status === 'Pendente') stats.pending++;
      else if (app.status === 'Em Análise') stats.inReview++;
      else if (app.status === 'Aceito') stats.accepted++;
      else if (app.status === 'Rejeitado') stats.rejected++;

      // Category Count
      stats.byCategory[app.category] = (stats.byCategory[app.category] || 0) + 1;

      // Date Count
      const dateStr = new Date(app.createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
      stats.byDate[dateStr] = (stats.byDate[dateStr] || 0) + 1;
    });

    return stats;
  };

  const stats = getStatistics();

  // Filter & Search application summaries
  const filteredApps = applications.filter(app => {
    const matchesSearch = 
      app.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.biNumber && app.biNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      app.phone.includes(searchTerm);

    const matchesCategory = filterCategory === '' || app.category === filterCategory;
    const matchesStatus = filterStatus === '' || app.status === filterStatus;
    const matchesCourse = filterCourse === '' || app.course === filterCourse;

    return matchesSearch && matchesCategory && matchesStatus && matchesCourse;
  });

  // Get status color styling
  const getStatusStyle = (status: ApplicationStatus) => {
    switch (status) {
      case 'Pendente':
        return 'bg-amber-50 text-amber-700 border-amber-200/50';
      case 'Em Análise':
        return 'bg-blue-50 text-blue-700 border-blue-200/50';
      case 'Aceito':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/50';
      case 'Rejeitado':
        return 'bg-rose-50 text-rose-700 border-rose-200/50';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Unique list of categories in applications for filter dropdown
  const uniqueCategories = Array.from(new Set(applications.map(app => app.category)));

  // Unique list of courses in applications for filter dropdown
  const uniqueCourses = Array.from(new Set(applications.map(app => app.course).filter(Boolean)));

  return (
    <div id="admin-panel-container" className="max-w-7xl mx-auto space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-sans">
              Painel de Recrutamento
            </h1>
            <AngolaFlag className="w-6 h-4 shadow-sm rounded" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Gestão, triagem e análise de candidaturas de emprego recebidas
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            id="btn-refresh"
            onClick={fetchApplications}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Atualizar Candidaturas"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
          <button
            id="btn-clear-stats"
            onClick={handleClearAllApplications}
            className="px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/50 text-amber-700 hover:text-amber-800 transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
            title="Excluir todas as candidaturas e zerar estatísticas"
          >
            <Trash2 className="w-4 h-4 text-amber-600" />
            <span>Zerar Estatísticas</span>
          </button>
          <button
            id="btn-logout"
            onClick={onLogout}
            className="px-4 py-2.5 rounded-xl border border-rose-100 hover:bg-rose-50/50 text-rose-600 hover:text-rose-700 transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair do Painel</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Total</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{stats.total}</h3>
          </div>
        </div>

        {/* Pendente Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100/30">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Pendentes</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{stats.pending}</h3>
          </div>
        </div>

        {/* Em Análise Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100/30">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Em Análise</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{stats.inReview}</h3>
          </div>
        </div>

        {/* Aceito Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100/30">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Aceitos</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{stats.accepted}</h3>
          </div>
        </div>

        {/* Rejeitado Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100/30">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Rejeitados</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{stats.rejected}</h3>
          </div>
        </div>
      </div>

      {/* Visual Analytics / Mini-Dashboard Charts */}
      {applications.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Chart 1: Category Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30">
            <h4 className="text-sm font-bold text-slate-800 tracking-tight mb-4 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-500" />
              <span>Candidaturas por Categoria</span>
            </h4>
            <div className="space-y-3.5">
              {Object.entries(stats.byCategory).map(([cat, count]) => {
                const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700 truncate max-w-[80%]">{cat}</span>
                      <span className="font-bold text-slate-500">{count} ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500" 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chart 2: Status Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/30">
            <h4 className="text-sm font-bold text-slate-800 tracking-tight mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-500" />
              <span>Estado do Processamento</span>
            </h4>
            <div className="space-y-3.5">
              {[
                { label: 'Pendentes', count: stats.pending, color: 'bg-amber-500' },
                { label: 'Em Análise', count: stats.inReview, color: 'bg-blue-500' },
                { label: 'Aceites', count: stats.accepted, color: 'bg-emerald-500' },
                { label: 'Rejeitados', count: stats.rejected, color: 'bg-rose-500' }
              ].map(({ label, count, color }) => {
                const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700">{label}</span>
                      <span className="font-bold text-slate-500">{count} ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${color} rounded-full transition-all duration-500`} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Relatórios Oficiais para Partilhar Section */}
      {applications.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-950 p-6 text-white shadow-xl flex flex-col gap-5">
          <div>
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-extrabold font-sans tracking-tight">Relatórios Oficiais para Partilhar</h3>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              Gere pautas oficiais em formato PDF das candidaturas homologadas para impressão ou partilha digital externa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Lista Geral */}
            <button
              id="btn-export-all"
              onClick={() => handleExportReportPDF('all')}
              disabled={isExporting}
              className="p-4 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 hover:border-indigo-500/50 text-left transition-all group flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-50"
            >
              <div className="flex justify-between items-start w-full">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-all">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Lista Geral</span>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200">Exportar Pauta Geral</h4>
                <p className="text-[10px] text-slate-400 mt-1">Todos os {stats.total} candidatos inscritos na base de dados.</p>
              </div>
            </button>

            {/* Lista de Aceites */}
            <button
              id="btn-export-accepted"
              onClick={() => handleExportReportPDF('accepted')}
              disabled={isExporting}
              className="p-4 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 hover:border-emerald-500/50 text-left transition-all group flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-50"
            >
              <div className="flex justify-between items-start w-full">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Admitidos</span>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200">Exportar Admitidos</h4>
                <p className="text-[10px] text-slate-400 mt-1">{stats.accepted} candidatos com estatuto aprovado/aceite.</p>
              </div>
            </button>

            {/* Lista de Rejeitados */}
            <button
              id="btn-export-rejected"
              onClick={() => handleExportReportPDF('rejected')}
              disabled={isExporting}
              className="p-4 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 hover:border-rose-500/50 text-left transition-all group flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-50"
            >
              <div className="flex justify-between items-start w-full">
                <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-all">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Excluídos</span>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200">Exportar Excluídos</h4>
                <p className="text-[10px] text-slate-400 mt-1">{stats.rejected} candidatos com inscrição rejeitada.</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Main List & Filters Section */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xl shadow-slate-100/30 overflow-hidden">
        
        {/* Search and Filters Bar */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                id="search-candidate"
                type="text"
                placeholder="Pesquisar por nome, BI ou telefone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-xl border border-slate-200 placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Filter Category */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Filter className="w-3.5 h-3.5" />
              </span>
              <select
                id="filter-category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-xl border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
              >
                <option value="">Filtrar Categoria (Todas)</option>
                {uniqueCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Filter Course */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Filter className="w-3.5 h-3.5" />
              </span>
              <select
                id="filter-course"
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-xl border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
              >
                <option value="">Filtrar Curso (Todos)</option>
                {uniqueCourses.map(crs => (
                  <option key={crs} value={crs}>{crs}</option>
                ))}
              </select>
            </div>

            {/* Filter Status */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Filter className="w-3.5 h-3.5" />
              </span>
              <select
                id="filter-status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-xl border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
              >
                <option value="">Filtrar Estado (Todos)</option>
                <option value="Pendente">Pendentes</option>
                <option value="Em Análise">Em Análise</option>
                <option value="Aceito">Aceitos</option>
                <option value="Rejeitado">Rejeitados</option>
              </select>
            </div>
          </div>
        </div>

        {/* Applications List & Table */}
        {loading ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></div>
            <p className="text-xs text-slate-500 font-semibold">A carregar candidaturas...</p>
          </div>
        ) : error ? (
          <div className="py-16 text-center text-rose-500 flex flex-col items-center justify-center gap-2">
            <AlertCircle className="w-8 h-8" />
            <p className="text-xs font-semibold">{error}</p>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <Users className="w-9 h-9 opacity-50" />
            <p className="text-sm font-semibold text-slate-500">Nenhuma candidatura encontrada</p>
            <p className="text-xs text-slate-400">Tente ajustar os critérios de pesquisa ou filtros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 text-[11px] font-bold tracking-wider uppercase">
                  <th className="py-3.5 px-5">Candidato</th>
                  <th className="py-3.5 px-4">Categoria / Classe</th>
                  <th className="py-3.5 px-4">Envio</th>
                  <th className="py-3.5 px-4 text-center">Ficheiros</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredApps.map((app) => (
                  <tr 
                    key={app.id} 
                    className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                    onClick={() => handleSelectApplication(app.id)}
                  >
                    {/* Name & Contact */}
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">
                        {app.fullName}
                      </div>
                      <div className="text-slate-400 text-xs mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 items-center">
                        <span className="flex items-center gap-0.5"><FileText className="w-3 h-3" />{app.biNumber}</span>
                        <span className="text-slate-200">•</span>
                        <span className="flex items-center gap-0.5"><Phone className="w-3 h-3" />{app.phone}</span>
                      </div>
                    </td>

                    {/* Category & Course */}
                    <td className="py-4 px-4 max-w-[240px]">
                      <div className="font-semibold text-slate-700 truncate" title={app.category}>{app.category}</div>
                      {app.course && (
                        <div className="text-emerald-700 font-bold text-[10px] mt-0.5 truncate" title={app.course}>
                          Curso: {app.course}
                        </div>
                      )}
                    </td>

                    {/* Submitted Date */}
                    <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(app.createdAt).toLocaleDateString('pt-PT', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>

                    {/* Uploaded Indicators */}
                    <td className="py-4 px-4 text-center whitespace-nowrap">
                      <div className="flex justify-center items-center gap-1.5">
                        {app.hasFoto && (
                          <span className="px-1.5 py-0.5 bg-indigo-50 text-[10px] font-bold text-indigo-600 rounded" title="Foto">FOTO</span>
                        )}
                        {app.hasBi && (
                          <span className="px-1.5 py-0.5 bg-emerald-50 text-[10px] font-bold text-emerald-600 rounded" title="BI">BI</span>
                        )}
                        {app.hasCertificado && (
                          <span className="px-1.5 py-0.5 bg-amber-50 text-[10px] font-bold text-amber-600 rounded" title="Certificado">CERT</span>
                        )}
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${getStatusStyle(app.status)}`}>
                        {app.status}
                      </span>
                    </td>

                    {/* Action Button */}
                    <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        id={`btn-view-${app.id}`}
                        onClick={() => handleSelectApplication(app.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                      >
                        <span>Analisar</span>
                        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Details Modal (Full Profile and Management) */}
      <AnimatePresence>
        {selectedApp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-end p-0 md:p-4"
            onClick={() => setSelectedApp(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="w-full max-w-2xl h-full md:h-[95vh] bg-white rounded-none md:rounded-2xl border-l border-slate-100 flex flex-col shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${getStatusStyle(selectedApp.status)}`}>
                    {selectedApp.status}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">Submetido em {new Date(selectedApp.createdAt).toLocaleString('pt-PT')}</span>
                </div>
                <button
                  id="modal-close-btn"
                  onClick={() => setSelectedApp(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-7">
                {/* Candidate Intro */}
                <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                  {selectedApp.foto ? (
                    <img
                      src={selectedApp.foto.base64}
                      alt={selectedApp.fullName}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                      <Users className="w-7 h-7" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800 tracking-tight font-sans">{selectedApp.fullName}</h2>
                    <div className="text-slate-500 text-xs font-semibold mt-1.5 flex flex-col gap-1">
                      <p><span className="text-indigo-600 font-bold">Categoria:</span> {selectedApp.category}</p>
                      {selectedApp.course && (
                        <p><span className="text-emerald-700 font-bold">Curso / Especialidade:</span> {selectedApp.course}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Grid Contact & Social Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600">
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>BI: <strong className="text-slate-800 font-mono">{selectedApp.biNumber}</strong></span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Nasc.: <strong className="text-slate-800">
                        {new Date(selectedApp.birthDate).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </strong></span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <a href={`tel:${selectedApp.phone}`} className="hover:text-indigo-600 underline font-medium">{selectedApp.phone}</a>
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Candidatura: <strong className="text-slate-800">{selectedApp.province} / {selectedApp.municipality}</strong></span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate" title={selectedApp.residence}>Res.: <span className="text-slate-800 font-medium">{selectedApp.residence}</span></span>
                    </p>
                  </div>
                </div>

                {/* Downloadable Documents Section */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">Ficheiros Anexados</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Foto Download */}
                    {selectedApp.foto && (
                      <a
                        href={`/api/applications/${selectedApp.id}/file/foto`}
                        target="_blank"
                        className="flex items-center justify-between p-3.5 bg-white border border-slate-200 hover:border-indigo-200 rounded-xl hover:bg-indigo-50/10 transition-all text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <FileDown className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="truncate">{selectedApp.foto.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 ml-2">Foto</span>
                      </a>
                    )}

                    {/* BI Download */}
                    {selectedApp.bi && (
                      <a
                        href={`/api/applications/${selectedApp.id}/file/bi`}
                        target="_blank"
                        className="flex items-center justify-between p-3.5 bg-white border border-slate-200 hover:border-indigo-200 rounded-xl hover:bg-indigo-50/10 transition-all text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <FileDown className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="truncate">{selectedApp.bi.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 ml-2">BI</span>
                      </a>
                    )}

                    {/* Certificado Download */}
                    {selectedApp.certificado && (
                      <a
                        href={`/api/applications/${selectedApp.id}/file/certificado`}
                        target="_blank"
                        className="flex items-center justify-between p-3.5 bg-white border border-slate-200 hover:border-indigo-200 rounded-xl hover:bg-indigo-50/10 transition-all text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <FileDown className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="truncate">{selectedApp.certificado.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 ml-2">Certificado</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Recruiter Evaluation Notes */}
                <div className="space-y-2.5 pt-4 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                    <span>Avaliação Interna (Privada)</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Escreva notas privadas sobre o perfil, entrevista ou referências do candidato..."
                    value={recruiterNotes}
                    onChange={(e) => setRecruiterNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-50/30 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 text-slate-800 transition-all placeholder-slate-400 font-medium"
                  />
                  <div className="flex justify-end">
                    <button
                      id="save-notes-btn"
                      onClick={handleSaveNotes}
                      className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-1.5 px-3.5 rounded-lg text-xs transition-all cursor-pointer shadow-sm"
                    >
                      Guardar Notas
                    </button>
                  </div>
                </div>
              </div>

              {/* Status Update / Action Bar (Fixed at the bottom) */}
              <div className="p-5 border-t border-slate-100 bg-slate-50/80 shrink-0 flex flex-col gap-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Alterar Estado da Candidatura</p>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    id="btn-status-pending"
                    onClick={() => handleUpdateStatus('Pendente')}
                    disabled={updatingStatus !== null}
                    className={`py-2 px-1 rounded-xl text-[10px] font-extrabold uppercase border transition-all cursor-pointer flex items-center justify-center ${
                      selectedApp.status === 'Pendente'
                        ? 'bg-amber-100 border-amber-300 text-amber-800 font-black'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Pendente
                  </button>
                  <button
                    id="btn-status-in-review"
                    onClick={() => handleUpdateStatus('Em Análise')}
                    disabled={updatingStatus !== null}
                    className={`py-2 px-1 rounded-xl text-[10px] font-extrabold uppercase border transition-all cursor-pointer flex items-center justify-center ${
                      selectedApp.status === 'Em Análise'
                        ? 'bg-blue-100 border-blue-300 text-blue-800 font-black'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Em Análise
                  </button>
                  <button
                    id="btn-status-accepted"
                    onClick={() => handleUpdateStatus('Aceito')}
                    disabled={updatingStatus !== null}
                    className={`py-2 px-1 rounded-xl text-[10px] font-extrabold uppercase border transition-all cursor-pointer flex items-center justify-center ${
                      selectedApp.status === 'Aceito'
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800 font-black'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Aprovar
                  </button>
                  <button
                    id="btn-status-rejected"
                    onClick={() => handleUpdateStatus('Rejeitado')}
                    disabled={updatingStatus !== null}
                    className={`py-2 px-1 rounded-xl text-[10px] font-extrabold uppercase border transition-all cursor-pointer flex items-center justify-center ${
                      selectedApp.status === 'Rejeitado'
                        ? 'bg-rose-100 border-rose-300 text-rose-800 font-black'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Rejeitar
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Off-Screen Container for Official PDF Report Exports */}
      {reportType && (
        <div className="absolute top-[-9999px] left-[-9999px]">
          <div 
            ref={reportRef} 
            className="w-[820px] p-12 bg-white text-slate-900 font-sans border border-slate-200 space-y-6 relative"
          >
            {/* Angola National Emblem or Crest Representation */}
            <div className="flex flex-col items-center text-center space-y-1 bg-white">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">República de Angola</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Governo Provincial do Bié</span>
              <span className="text-xs font-black uppercase tracking-tight text-slate-800 border-b-2 border-slate-900 pb-1.5 px-6">
                Gabinete Provincial da Educação
              </span>
            </div>

            {/* Document Title Section */}
            <div className="text-center space-y-1 bg-white pt-2">
              <h1 className="text-sm font-extrabold uppercase tracking-wide text-slate-950">
                {reportType === 'accepted' ? 'LISTA DE CANDIDATOS ADMITIDOS (ACEITES)' : 
                 reportType === 'rejected' ? 'LISTA DE CANDIDATOS EXCLUÍDOS (REJEITADOS)' : 
                 'LISTA GERAL DE INSCRIÇÕES RECEBIDAS'}
              </h1>
              <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                Concurso Público de Ingresso de Professores • Província do Bié
              </p>
            </div>

            {/* Document Metadata block */}
            <div className="grid grid-cols-2 gap-4 text-[9px] text-slate-600 bg-slate-50 p-3 rounded border border-slate-200">
              <div className="space-y-0.5">
                <p><strong>Região Administrativa:</strong> Província do Bié</p>
                <p><strong>Gabinete Responsável:</strong> Direção dos Recursos Humanos da Educação</p>
                <p><strong>Âmbito:</strong> Recrutamento Geral e Especializado</p>
              </div>
              <div className="text-right space-y-0.5">
                <p><strong>Data de Emissão:</strong> {new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                <p><strong>Total de Registos:</strong> {
                  applications.filter(app => {
                    if (reportType === 'accepted') return app.status === 'Aceito';
                    if (reportType === 'rejected') return app.status === 'Rejeitado';
                    return true;
                  }).length
                } candidatos</p>
                <p><strong>Estado do Documento:</strong> Relatório Oficial Homologado</p>
              </div>
            </div>

            {/* Main Candidates Table */}
            <div className="border border-slate-300 rounded overflow-hidden">
              <table className="w-full text-left text-[8px] border-collapse bg-white">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase">
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-8">N.º</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Nome Completo</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-24">N.º Bilhete (BI)</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-20">Contacto</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Categoria Candidatada</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Curso / Especialidade</th>
                    <th className="py-2.5 px-3 text-center w-16">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {applications
                    .filter(app => {
                      if (reportType === 'accepted') return app.status === 'Aceito';
                      if (reportType === 'rejected') return app.status === 'Rejeitado';
                      return true;
                    })
                    .map((app, index) => (
                      <tr key={app.id} className="even:bg-slate-50/50">
                        <td className="py-2 px-3 border-r border-slate-200 text-center font-mono font-bold">{index + 1}</td>
                        <td className="py-2 px-3 border-r border-slate-200 font-bold text-slate-900">{app.fullName}</td>
                        <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-700">{app.biNumber}</td>
                        <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-700">{app.phone}</td>
                        <td className="py-2 px-3 border-r border-slate-200 text-slate-600">{app.category}</td>
                        <td className="py-2 px-3 border-r border-slate-200 text-slate-700 font-bold">{app.course || 'Não especificado'}</td>
                        <td className="py-2 px-3 text-center font-bold">
                          <span className={
                            app.status === 'Aceito' ? 'text-emerald-700' : 
                            app.status === 'Rejeitado' ? 'text-rose-700' : 'text-amber-700'
                          }>
                            {app.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {applications.filter(app => {
                    if (reportType === 'accepted') return app.status === 'Aceito';
                    if (reportType === 'rejected') return app.status === 'Rejeitado';
                    return true;
                  }).length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-bold italic">
                        Nenhum candidato registado nesta categoria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Official Stamp areas */}
            <div className="grid grid-cols-2 gap-12 pt-12 border-t border-slate-200 text-center text-[8px] font-bold text-slate-500 uppercase tracking-widest bg-white">
              <div className="space-y-10">
                <div className="border-b border-slate-300 w-3/4 mx-auto h-4"></div>
                <span>O Gabinete de Recrutamento</span>
              </div>
              <div className="space-y-10">
                <div className="border-b border-slate-300 w-3/4 mx-auto h-4"></div>
                <span>O Diretor do Gabinete de Educação</span>
              </div>
            </div>

            {/* Small fine print */}
            <div className="text-center text-[7px] text-slate-400 pt-8 italic font-semibold">
              Sistema Oficial GPEB Concursos - Governo Provincial do Bié. Este documento é uma cópia autenticada por via electrónica.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
