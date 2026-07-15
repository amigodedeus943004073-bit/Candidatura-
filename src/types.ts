export interface ApplicationFile {
  name: string;
  size: number;
  type: string;
  base64: string; // data:MIME;base64,...
}

export type ApplicationStatus = 'Pendente' | 'Em Análise' | 'Aceito' | 'Rejeitado';

export interface Application {
  id: string;
  fullName: string;
  email?: string;
  phone: string;
  biNumber: string;
  birthDate: string;
  residence: string;
  province: string;
  municipality: string;
  category: string;     // e.g. "Tecnologia da Informação", "Finanças", etc.
  classLevel: string;   // e.g. "Júnior", "Pleno", "Sénior"
  course?: string;      // Course / specialty (e.g. Ensino Primário, Matemática, Física, etc.)
  experienceYears: number;
  linkedin?: string;
  portfolio?: string;
  notes?: string;       // Candidate's cover letter / notes
  status: ApplicationStatus;
  recruiterNotes?: string; // Recruiter private notes
  createdAt: string;    // ISO timestamp
  
  // Uploaded files (as Base64 payloads or paths)
  foto?: ApplicationFile;
  bi?: ApplicationFile;
  curriculo?: ApplicationFile;
  certificado?: ApplicationFile;
}

export interface ApplicationSummary {
  id: string;
  fullName: string;
  email?: string;
  phone: string;
  biNumber: string;
  birthDate: string;
  residence: string;
  province: string;
  municipality: string;
  category: string;
  classLevel: string;
  course?: string;
  experienceYears: number;
  status: ApplicationStatus;
  createdAt: string;
  hasFoto: boolean;
  hasBi: boolean;
  hasCurriculo: boolean;
  hasCertificado: boolean;
  recruiterNotes?: string;
}

export interface Statistics {
  total: number;
  pending: number;
  inReview: number;
  accepted: number;
  rejected: number;
  byCategory: { [key: string]: number };
  byClassLevel: { [key: string]: number };
  byDate: { [date: string]: number };
}
