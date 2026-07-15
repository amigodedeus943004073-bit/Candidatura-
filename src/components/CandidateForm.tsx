import React, { useState, useRef } from 'react';
import { 
  User, Mail, Phone, Briefcase, Award, Calendar, Link2, 
  FileText, Upload, Image, FileCheck, Trash2, CheckCircle, 
  AlertCircle, ArrowRight, ArrowLeft, Download, Printer, MapPin,
  FileDown, RefreshCw, BookmarkCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ApplicationFile, Application } from '../types';
import { ANGOLA_PROVINCES } from '../angolaData';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import AngolaFlag from './AngolaFlag';

interface CandidateFormProps {
  onSuccess: () => void;
}

// Predefined vacancy categories for Carreira Docente & Regime Geral (GPEB Bié)
const CATEGORIES = [
  'Professor do Ensino Primário e Secundário do 13.º Grau (Ensino Médio)',
  'Professor do Ensino Primário e Secundário do 6.º Grau (Licenciatura)',
  'Técnico Médio de 3.ª Classe (Especialidade Administração Pública)',
  'Técnico Médio de 3.ª Classe (Especialidade Informática)'
];

// Predefined courses/specialities
const COURSES = [
  'Ensino Primário',
  'Pré-Escolar',
  'Ensino da Matemática',
  'Ensino da Física',
  'Ensino da Língua Portuguesa',
  'Ensino da História',
  'Ensino da Geografia',
  'Ensino da Biologia',
  'Ensino da Química',
  'Língua Inglesa',
  'Educação Física',
  'Educação Visual e Plástica',
  'Psicologia',
  'Administração Pública',
  'Informática',
  'Outro'
];

// Predefined professional classes / levels
const CLASS_LEVELS = [
  { value: 'Ensino Médio / Pedagógico', label: 'Ensino Médio / Pedagógico (Exigido p/ 13.º Grau)' },
  { value: 'Ensino Superior / Licenciatura', label: 'Ensino Superior / Licenciatura (Exigido p/ 6.º Grau)' },
  { value: 'II Ciclo do Ensino Secundário', label: 'II Ciclo do Ensino Secundário Concluído (Exigido p/ Técnico Médio)' }
];

export default function CandidateForm({ onSuccess }: CandidateFormProps) {
  // Candidate form fields state
  const [fullName, setFullName] = useState('');
  const [biNumber, setBiNumber] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [residence, setResidence] = useState('');
  const [province, setProvince] = useState('Bié');
  const [municipality, setMunicipality] = useState('');
  const [category, setCategory] = useState('');
  const [classLevel, setClassLevel] = useState('');
  const [course, setCourse] = useState('');
  const [customCourse, setCustomCourse] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [notes, setNotes] = useState('');

  // Files state
  const [foto, setFoto] = useState<ApplicationFile | null>(null);
  const [bi, setBi] = useState<ApplicationFile | null>(null);
  const [curriculo, setCurriculo] = useState<ApplicationFile | null>(null);
  const [certificado, setCertificado] = useState<ApplicationFile | null>(null);

  // Drag states
  const [dragActive, setDragActive] = useState<{ [key: string]: boolean }>({
    foto: false,
    bi: false,
    curriculo: false,
    certificado: false
  });

  // Flow & visual feedback state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [step, setStep] = useState(1); // 1 = Registration Form, 2 = File Uploads
  
  // Successful Application result for Voucher/Receipt
  const [registeredApp, setRegisteredApp] = useState<Application | null>(null);

  // Print & PDF reference
  const voucherRef = useRef<HTMLDivElement>(null);

  // File Inputs references
  const fileInputRefs = {
    foto: useRef<HTMLInputElement>(null),
    bi: useRef<HTMLInputElement>(null),
    curriculo: useRef<HTMLInputElement>(null),
    certificado: useRef<HTMLInputElement>(null)
  };

  // Convert File to Base64 helper
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Handle local file selection
  const handleFileChange = async (type: 'foto' | 'bi' | 'curriculo' | 'certificado', file: File) => {
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';

    if (type === 'foto' && !isImage) {
      alert('Por favor, carregue apenas ficheiros de imagem (JPG, PNG) para a sua Foto.');
      return;
    }

    if (type === 'curriculo' && !isPdf) {
      alert('O Currículo deve estar exclusivamente no formato PDF.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('O ficheiro excede o tamanho limite de 5MB.');
      return;
    }

    try {
      const base64Str = await convertToBase64(file);
      const appFile: ApplicationFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        base64: base64Str
      };

      if (type === 'foto') setFoto(appFile);
      else if (type === 'bi') setBi(appFile);
      else if (type === 'curriculo') setCurriculo(appFile);
      else if (type === 'certificado') setCertificado(appFile);
    } catch (err) {
      console.error('Error reading file:', err);
      alert('Ocorreu um erro ao processar o ficheiro.');
    }
  };

  // Drag and Drop event handlers
  const handleDrag = (e: React.DragEvent, type: string, active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [type]: active }));
  };

  const handleDrop = async (e: React.DragEvent, type: 'foto' | 'bi' | 'curriculo' | 'certificado') => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [type]: false }));

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await handleFileChange(type, e.dataTransfer.files[0]);
    }
  };

  // Validate current step before proceeding
  const handleNextStep = () => {
    if (step === 1) {
      if (!fullName.trim() || !biNumber.trim() || !birthDate || !phone.trim() || !residence.trim() || !province || !municipality || !category || !course) {
        setErrorMessage('Por favor, preencha todos os campos obrigatórios (*).');
        return;
      }
      if (course === 'Outro' && !customCourse.trim()) {
        setErrorMessage('Por favor, especifique o nome do curso.');
        return;
      }
      setErrorMessage(null);
      setStep(2);
    }
  };

  const handlePrevStep = () => {
    setErrorMessage(null);
    setStep(1);
  };

  // Reset form fields
  const resetForm = () => {
    setFullName('');
    setBiNumber('');
    setBirthDate('');
    setPhone('');
    setResidence('');
    setProvince('Bié');
    setMunicipality('');
    setCategory('');
    setClassLevel('');
    setCourse('');
    setCustomCourse('');
    setExperienceYears('');
    setLinkedin('');
    setPortfolio('');
    setNotes('');
    setFoto(null);
    setBi(null);
    setCurriculo(null);
    setCertificado(null);
    setStep(1);
    setErrorMessage(null);
    setSuccessMessage(null);
    setRegisteredApp(null);
  };

  // Submit form payload to server
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!bi) {
      setErrorMessage('O upload do Bilhete de Identidade (BI) é obrigatório.');
      return;
    }
    if (!certificado) {
      setErrorMessage('O upload do Certificado de Habilitações é obrigatório.');
      return;
    }
    if (!foto) {
      setErrorMessage('A Fotografia de rosto tipo passe é obrigatória para o registo do rosto.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const payload = {
      fullName,
      phone,
      biNumber,
      birthDate,
      residence,
      province,
      municipality,
      category,
      classLevel,
      course: course === 'Outro' ? customCourse : course,
      experienceYears: experienceYears ? parseInt(experienceYears, 10) : 0,
      linkedin: '',
      portfolio: '',
      notes,
      foto,
      bi,
      curriculo: null,
      certificado
    };

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage('Candidatura submetida com sucesso! A sua Ficha de Inscrição foi gerada abaixo.');
        setRegisteredApp(data.application);
        setIsSubmitting(false);
        // Do not auto-reset instantly so they can print/download their receipt
      } else {
        setErrorMessage(data.error || 'Ocorreu um erro ao submeter a sua candidatura. Tente novamente.');
        setIsSubmitting(false);
      }
    } catch (err) {
      setErrorMessage('Não foi possível ligar ao servidor. Por favor, tente novamente mais tarde.');
      setIsSubmitting(false);
    }
  };

  // Generate PDF and trigger download
  const handleDownloadPDF = async () => {
    const element = voucherRef.current;
    if (!element) return;

    setIsDownloading(true);
    try {
      // Small delay to ensure rendering is complete
      await new Promise((resolve) => setTimeout(resolve, 300));
      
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
      pdf.save(`Ficha_Inscricao_${fullName.trim().replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Erro ao gerar o ficheiro PDF. Por favor, utilize a opção de Impressão para guardar em PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Trigger standard printer/save PDF
  const handlePrint = () => {
    window.print();
  };

  // Filter municipalities list based on selected province
  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setProvince(e.target.value);
    setMunicipality('');
  };

  const selectedProvinceData = ANGOLA_PROVINCES.find(p => p.name === province);
  const municipalitiesList = selectedProvinceData ? selectedProvinceData.municipalities : [];

  // Render a clean upload container
  const renderUploadBox = (
    type: 'foto' | 'bi' | 'curriculo' | 'certificado',
    label: string,
    description: string,
    accept: string,
    required = false,
    uploadedFile: ApplicationFile | null,
    setFile: React.Dispatch<React.SetStateAction<ApplicationFile | null>>
  ) => {
    const isDrag = dragActive[type];
    const inputRef = fileInputRefs[type];

    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
          {uploadedFile && (
            <button
              id={`delete-file-btn-${type}`}
              type="button"
              onClick={() => setFile(null)}
              className="text-[10px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remover</span>
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!uploadedFile ? (
            <motion.div
              key="uploader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onDragOver={(e) => handleDrag(e, type, true)}
              onDragLeave={(e) => handleDrag(e, type, false)}
              onDrop={(e) => handleDrop(e, type)}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
                isDrag 
                  ? 'border-indigo-500 bg-indigo-50/40 scale-[0.99]' 
                  : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept={accept}
                onChange={(e) => e.target.files && handleFileChange(type, e.target.files[0])}
                className="hidden"
              />
              <div className="w-9 h-9 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                {type === 'foto' ? <Image className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Carregar ou arrastar ficheiro</p>
                <p className="text-[10px] text-slate-400 mt-1">{description}</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="uploaded"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="border border-slate-200 bg-emerald-50/10 rounded-xl p-3.5 flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                {type === 'foto' ? (
                  <img
                    src={uploadedFile.base64}
                    alt="Preview"
                    className="w-full h-full object-cover rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <FileCheck className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 truncate">{uploadedFile.name}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB • Carregado
                </p>
              </div>
              <div className="flex items-center text-emerald-600 shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Self-contained Dynamic Printer CSS
  const printStyle = `
    @media print {
      body * {
        visibility: hidden !important;
      }
      #print-voucher-area, #print-voucher-area * {
        visibility: visible !important;
      }
      #print-voucher-area {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        background: white !important;
        color: black !important;
        box-shadow: none !important;
        border: none !important;
        padding: 0 !important;
      }
      .no-print {
        display: none !important;
      }
    }
  `;

  return (
    <div id="candidatura-form-container" className="max-w-3xl mx-auto">
      <style dangerouslySetInnerHTML={{ __html: printStyle }} />

      <AnimatePresence mode="wait">
        {registeredApp ? (
          // Voucher Generation view (Success Screen)
          <motion.div
            key="receipt-view"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            {/* Celebration Header */}
            <div className="text-center no-print">
              <div className="w-14 h-14 bg-emerald-50 border-2 border-emerald-500 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <BookmarkCheck className="w-8 h-8" />
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                Inscrição Submetida com Sucesso!
              </h2>
              <p className="text-slate-500 mt-2 text-sm max-w-lg mx-auto">
                Parabéns, {fullName.trim().split(' ')[0]}. A sua candidatura espontânea foi registada no nosso sistema. 
                Guarde a sua ficha de inscrição abaixo como comprovativo oficial de participação.
              </p>
            </div>

            {/* Official Registration Voucher (Ficha de Inscrição) */}
            <div 
              ref={voucherRef}
              id="print-voucher-area"
              className="bg-white rounded-2xl border-2 border-slate-300 p-6 md:p-10 shadow-xl relative overflow-hidden text-slate-800"
            >
              {/* Technical / Official Background Watermark Logo */}
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
                <Briefcase className="w-96 h-96" />
              </div>

              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-5 text-center space-y-2 relative z-10">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-500">República de Angola</h3>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Governo Provincial do Bié</h4>
                <h2 className="text-base font-black uppercase tracking-wider text-slate-800">Gabinete Provincial da Educação</h2>
                <div className="w-12 h-1 bg-slate-950 mx-auto my-2"></div>
                <h1 className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight bg-slate-100 py-2 px-4 rounded-lg inline-block">
                  Ficha de Inscrição Oficial
                </h1>
                <p className="text-xs text-slate-400 font-semibold tracking-wide">Concurso Público de Ingresso e Acesso 2026</p>
              </div>

              {/* Body Metadata Info */}
              <div className="py-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 relative z-10 text-xs">
                {/* Protocol Number */}
                <div className="pb-3 border-b border-slate-100 md:col-span-2 flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-500 uppercase tracking-wider">Número de Protocolo:</span>
                  <span className="font-mono text-sm font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded">
                    GPEB-{new Date(registeredApp.createdAt).getFullYear()}-{registeredApp.id.split('-').pop()?.toUpperCase() || 'REG'}
                  </span>
                </div>

                {/* Candidate Information */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Nome do Candidato</span>
                  <span className="font-extrabold text-slate-800 text-sm block">{registeredApp.fullName}</span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Número de Bilhete (BI)</span>
                  <span className="font-mono font-bold text-slate-800 text-sm block">{registeredApp.biNumber}</span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Data de Nascimento</span>
                  <span className="font-bold text-slate-800 text-sm block">
                    {new Date(registeredApp.birthDate).toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' })}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Contacto Telefónico</span>
                  <span className="font-bold text-slate-800 text-sm block">{registeredApp.phone}</span>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Residência Actual</span>
                  <span className="font-semibold text-slate-800 text-xs block bg-slate-50/50 p-2 rounded border border-slate-100">{registeredApp.residence}</span>
                </div>

                {/* Local Area of Candidature */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Província a se Candidatar</span>
                  <span className="font-bold text-slate-800 text-sm block flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{registeredApp.province}</span>
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Município a se Candidatar</span>
                  <span className="font-bold text-slate-800 text-sm block flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{registeredApp.municipality}</span>
                  </span>
                </div>

                {/* Career and Course details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:col-span-2">
                  <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Carreira / Categoria Selecionada</span>
                    <span className="font-extrabold text-indigo-950 text-xs block mt-1">{registeredApp.category}</span>
                  </div>
                  <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Curso / Especialidade</span>
                    <span className="font-extrabold text-indigo-950 text-xs block mt-1">{registeredApp.course || 'Não especificado'}</span>
                  </div>
                </div>
              </div>

              {/* Barcode & Stamp Footer area */}
              <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between items-center gap-6 text-xs text-slate-400 relative z-10">
                <div className="space-y-1.5 text-center sm:text-left">
                  <p className="font-semibold">Submetido em: <strong className="text-slate-600 font-mono">{new Date(registeredApp.createdAt).toLocaleString('pt-PT')}</strong></p>
                  <p className="text-[10px]">Autenticidade verificada digitalmente pelo GPEB Concursos</p>
                </div>
                
                {/* Visual Barcode/QR Placeholder */}
                <div className="flex flex-col items-center">
                  <div className="w-44 h-10 bg-slate-100 rounded border border-slate-200 flex items-center justify-between px-2 overflow-hidden py-1">
                    {[1,2,1,3,1,4,2,1,3,1,1,2,3,4,1,2,3,1,4,2,1,1,3,2,1].map((bar, idx) => (
                      <div 
                        key={idx} 
                        className="bg-slate-800 h-full transition-all" 
                        style={{ width: `${bar * 2}px` }} 
                      />
                    ))}
                  </div>
                  <span className="text-[9px] font-mono tracking-widest mt-1 text-slate-500">GPEB2026-{registeredApp.id.substring(4, 12).toUpperCase()}</span>
                </div>
              </div>

              {/* Official Seal sign off area */}
              <div className="mt-10 grid grid-cols-2 gap-6 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider relative z-10">
                <div className="space-y-10 pt-4">
                  <div className="border-b border-slate-300 w-3/4 mx-auto h-5"></div>
                  <span>Assinatura do Candidato</span>
                </div>
                <div className="space-y-10 pt-4">
                  <div className="border-b border-slate-300 w-3/4 mx-auto h-5"></div>
                  <span>O Júri do Concurso</span>
                </div>
              </div>
            </div>

            {/* Receipt Actions */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4 no-print">
              <button
                id="btn-download-voucher"
                type="button"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2.5 transition-all text-xs cursor-pointer shadow-lg shadow-indigo-500/15"
              >
                {isDownloading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>A gerar PDF oficial...</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4" />
                    <span>Descarregar Ficha de Inscrição</span>
                  </>
                )}
              </button>

              <button
                id="btn-print-voucher"
                type="button"
                onClick={handlePrint}
                className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2.5 transition-all text-xs cursor-pointer shadow-lg shadow-slate-950/15"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir / Guardar em PDF</span>
              </button>

              <button
                id="btn-new-registration"
                type="button"
                onClick={resetForm}
                className="w-full sm:w-auto bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2.5 transition-all text-xs cursor-pointer shadow-sm"
              >
                <span>Fazer Nova Candidatura</span>
              </button>
            </div>
          </motion.div>
        ) : (
          // Standard Registration Form with customized fields
          <div className="space-y-6">
            {/* Banner de Boas-vindas */}
            <div className="text-center mb-10 flex flex-col items-center">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100/80 border border-slate-200/60 mb-4 shadow-sm">
                <AngolaFlag className="w-5 h-3.5 shadow-sm rounded-sm" />
                <span className="text-[10px] md:text-xs font-bold text-slate-700 tracking-wider uppercase">República de Angola</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight font-sans">
                Concurso da Educação do Bié
              </h1>
              <p className="text-slate-500 mt-3 max-w-xl mx-auto leading-relaxed text-sm">
                Carreira Docente e Regime Geral de Ingresso. Preencha todos os dados pessoais obrigatórios e submeta os seus comprovativos oficiais (BI, Certificado de Habilitações e Foto).
              </p>
            </div>

            {/* Progress Tracker para excelente design */}
            <div className="mb-10 flex justify-center items-center gap-2">
              <div className={`flex items-center gap-2`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  1
                </div>
                <span className={`text-xs font-semibold ${step >= 1 ? 'text-slate-800' : 'text-slate-400'}`}>Dados Pessoais & Vaga</span>
              </div>
              <div className="w-10 h-[2px] bg-slate-200"></div>
              <div className={`flex items-center gap-2`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  2
                </div>
                <span className={`text-xs font-semibold ${step >= 2 ? 'text-slate-800' : 'text-slate-400'}`}>Documentos & Envio</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-xl shadow-slate-100/50 p-6 md:p-8">
              {/* Error Notification */}
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs flex items-start gap-3"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Por favor, verifique os dados</p>
                    <p className="mt-0.5 text-rose-600/95 leading-relaxed">{errorMessage}</p>
                  </div>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      <h3 className="text-base font-bold text-slate-800 pb-2 border-b border-slate-100 flex items-center gap-2">
                        <User className="w-4 h-4 text-indigo-500" />
                        <span>Informações Pessoais do Candidato</span>
                      </h3>

                      {/* Grid Nome & BI */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Nome Completo */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Nome Completo <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <User className="w-4 h-4" />
                            </span>
                            <input
                              id="form-fullname-input"
                              type="text"
                              placeholder="Ex: Carlos Manuel Silva"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                              required
                            />
                          </div>
                        </div>

                        {/* Número do BI */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Número do Bilhete de Identidade (BI) <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <FileText className="w-4 h-4" />
                            </span>
                            <input
                              id="form-bi-input"
                              type="text"
                              maxLength={14}
                              placeholder="Ex: 001234567LA089"
                              value={biNumber}
                              onChange={(e) => setBiNumber(e.target.value.toUpperCase())}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm font-mono"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Grid Data de Nascimento & Telefone */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Data de Nascimento */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Data de Nascimento <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <Calendar className="w-4 h-4" />
                            </span>
                            <input
                              id="form-birthdate-input"
                              type="date"
                              value={birthDate}
                              onChange={(e) => setBirthDate(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                              required
                            />
                          </div>
                        </div>

                        {/* Telefone */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Contacto Telefónico <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <Phone className="w-4 h-4" />
                            </span>
                            <input
                              id="form-phone-input"
                              type="tel"
                              placeholder="Ex: +244 923 456 789"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Residência Actual */}
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                          Residência Actual <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                            <MapPin className="w-4 h-4" />
                          </span>
                          <input
                            id="form-residence-input"
                            type="text"
                            placeholder="Ex: Bairro Sisto, Kuito, Bié"
                            value={residence}
                            onChange={(e) => setResidence(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                            required
                          />
                        </div>
                      </div>

                      {/* Onde quer se candidatar (Dynamic Provinces and Municipalities) */}
                      <h3 className="text-base font-bold text-slate-800 pt-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-indigo-500" />
                        <span>Local de Candidatura</span>
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Província Dropdown */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Província <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <MapPin className="w-4 h-4" />
                            </span>
                            <select
                              id="form-province-select"
                              value={province}
                              onChange={handleProvinceChange}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                              required
                            >
                              <option value="">Selecione a província...</option>
                              {ANGOLA_PROVINCES.map((prov) => (
                                <option key={prov.id} value={prov.name}>{prov.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Município Dropdown */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Município <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <MapPin className="w-4 h-4" />
                            </span>
                            <select
                              id="form-municipality-select"
                              value={municipality}
                              onChange={(e) => setMunicipality(e.target.value)}
                              disabled={!province}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                              required
                            >
                              <option value="">Selecione o município...</option>
                              {municipalitiesList.map((muni) => (
                                <option key={muni} value={muni}>{muni}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Professional details */}
                      <h3 className="text-base font-bold text-slate-800 pt-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-indigo-500" />
                        <span>Carreira e Vaga Pretendida</span>
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Categoria */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Categoria <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <Briefcase className="w-4 h-4" />
                            </span>
                            <select
                              id="form-category-select"
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                              required
                            >
                              <option value="">Selecione uma categoria...</option>
                              {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Curso / Especialidade */}
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                            Curso / Especialidade <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                              <Award className="w-4 h-4" />
                            </span>
                            <select
                              id="form-course-select"
                              value={course}
                              onChange={(e) => {
                                setCourse(e.target.value);
                                if (e.target.value !== 'Outro') {
                                  setCustomCourse('');
                                }
                              }}
                              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                              required
                            >
                              <option value="">Selecione um curso...</option>
                              {COURSES.map((crs) => (
                                <option key={crs} value={crs}>{crs}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Especifique Outro Curso if chosen */}
                      <AnimatePresence>
                        {course === 'Outro' && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-2 overflow-hidden"
                          >
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                              Especifique o Curso / Especialidade <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                                <Award className="w-4 h-4" />
                              </span>
                              <input
                                id="form-custom-course-input"
                                type="text"
                                placeholder="Especifique a sua formação (Ex: Licenciatura em Ensino Primário)"
                                value={customCourse}
                                onChange={(e) => setCustomCourse(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                                required={course === 'Outro'}
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Botão de Avançar */}
                      <div className="flex justify-end pt-4">
                        <button
                          id="form-next-btn"
                          type="button"
                          onClick={handleNextStep}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer text-sm"
                        >
                          <span>Seguinte (Documentos)</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      <h3 className="text-base font-bold text-slate-800 pb-2 border-b border-slate-100 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-500" />
                        <span>Documentação de Suporte</span>
                      </h3>

                      {/* Uploaders Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Foto de Perfil */}
                        {renderUploadBox(
                          'foto',
                          'Fotografia de Rosto (Tipo Passe)',
                          'Imagem (JPG, PNG) até 5MB. Deve conter o seu rosto bem visível.',
                          'image/*',
                          true,
                          foto,
                          setFoto
                        )}

                        {/* BI / Cartão de Cidadão */}
                        {renderUploadBox(
                          'bi',
                          'Bilhete de Identidade (BI)',
                          'PDF ou imagem (JPG, PNG) até 5MB',
                          'application/pdf,image/*',
                          true,
                          bi,
                          setBi
                        )}

                        {/* Certificado de Habilitações */}
                        {renderUploadBox(
                          'certificado',
                          'Certificado de Habilitações',
                          'PDF ou imagem (JPG, PNG) até 5MB',
                          'application/pdf,image/*',
                          true,
                          certificado,
                          setCertificado
                        )}
                      </div>

                      {/* Botões de Ação */}
                      <div className="flex justify-between items-center pt-6 border-t border-slate-100">
                        <button
                          id="form-prev-btn"
                          type="button"
                          onClick={handlePrevStep}
                          disabled={isSubmitting}
                          className="border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-800 font-medium px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer text-sm"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Voltar</span>
                        </button>

                        <button
                          id="form-submit-btn"
                          type="submit"
                          disabled={isSubmitting}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-7 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer text-sm shadow-md shadow-slate-950/10"
                        >
                          {isSubmitting ? 'A registar inscrição...' : 'Finalizar Inscrição'}
                          {!isSubmitting && <CheckCircle className="w-4 h-4" />}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
