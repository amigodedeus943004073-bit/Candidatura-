import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Set body parser limits because we are uploading files as base64 strings
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Path to store applications JSON file
const DB_FILE = path.join(process.cwd(), 'applications.json');

// Helper to load applications
function loadApplications() {
  let loaded: any[] = [];
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      loaded = JSON.parse(data);
    } else {
      loaded = getInitialMockData();
    }
  } catch (err) {
    console.error('Error reading applications file, using memory store instead:', err);
    loaded = getInitialMockData();
  }

  // De-duplicate: candidatura iguais ou número do BI idênticos são excluído automaticamente
  const seenBIs = new Set<string>();
  const uniqueApps: any[] = [];
  for (const app of loaded) {
    if (app && app.biNumber) {
      const biNormalized = app.biNumber.trim().toUpperCase();
      if (!seenBIs.has(biNormalized)) {
        seenBIs.add(biNormalized);
        uniqueApps.push(app);
      }
    } else if (app) {
      uniqueApps.push(app);
    }
  }
  return uniqueApps;
}

// Helper to save applications
function saveApplications(apps: any[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(apps, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing applications file:', err);
  }
}

// Generate initial empty dataset for launch (zerado)
function getInitialMockData() {
  return [];
}

// In-memory or loaded array of applications
let applications = loadApplications();

// Make sure initial mock applications are saved to disk
if (!fs.existsSync(DB_FILE)) {
  saveApplications(applications);
}

// Authentication Middleware helper
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin123';
function authenticateAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${ADMIN_PASS}`) {
    return res.status(401).json({ error: 'Não autorizado. Palavra-passe incorreta.' });
  }
  next();
}

// API Endpoints

// 1. Submit Application
app.post('/api/applications', (req, res) => {
  const {
    fullName,
    email,
    phone,
    biNumber,
    birthDate,
    residence,
    province,
    municipality,
    category,
    classLevel,
    course,
    experienceYears,
    linkedin,
    portfolio,
    notes,
    foto,
    bi,
    curriculo,
    certificado
  } = req.body;

  // Basic validation
  if (!fullName || !biNumber || !birthDate || !phone || !residence || !province || !municipality || !category) {
    return res.status(400).json({ error: 'Por favor, preencha todos os campos obrigatórios.' });
  }

  // Check if BI already exists: duplicate BI numbers are automatically excluded/rejected
  const biNormalized = biNumber.trim().toUpperCase();
  const isDuplicate = applications.some(app => app.biNumber.trim().toUpperCase() === biNormalized);
  if (isDuplicate) {
    return res.status(400).json({ error: 'Candidatura rejeitada: Já existe uma candidatura registada com este número de BI. Candidaturas duplicadas são excluídas automaticamente.' });
  }

  // Verify that BI, Certificate, and Photo are uploaded (CV is no longer required)
  if (!bi || !bi.base64) {
    return res.status(400).json({ error: 'O upload do Bilhete de Identidade (BI) é obrigatório.' });
  }
  if (!certificado || !certificado.base64) {
    return res.status(400).json({ error: 'O upload do Certificado de Habilitações é obrigatório.' });
  }
  if (!foto || !foto.base64) {
    return res.status(400).json({ error: 'A Fotografia de rosto tipo passe é obrigatória.' });
  }

  const newApplication = {
    id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fullName,
    email: email || '',
    phone,
    biNumber,
    birthDate,
    residence,
    province,
    municipality,
    category,
    classLevel: classLevel || '',
    course: course || '',
    experienceYears: Number(experienceYears) || 0,
    linkedin: linkedin || '',
    portfolio: portfolio || '',
    notes: notes || '',
    status: 'Pendente',
    recruiterNotes: '',
    createdAt: new Date().toISOString(),
    foto,
    bi,
    curriculo,
    certificado
  };

  applications.push(newApplication);
  saveApplications(applications);

  res.status(201).json({
    message: 'Candidatura submetida com sucesso!',
    id: newApplication.id,
    application: newApplication
  });
});

// 2. Get All Applications (Summarized for performance/safety)
app.get('/api/applications', authenticateAdmin, (req, res) => {
  const summaries = applications.map(app => ({
    id: app.id,
    fullName: app.fullName,
    email: app.email,
    phone: app.phone,
    biNumber: app.biNumber || '',
    birthDate: app.birthDate || '',
    residence: app.residence || '',
    province: app.province || '',
    municipality: app.municipality || '',
    category: app.category,
    classLevel: app.classLevel,
    course: app.course || '',
    experienceYears: app.experienceYears,
    status: app.status,
    createdAt: app.createdAt,
    hasFoto: !!app.foto,
    hasBi: !!app.bi,
    hasCurriculo: !!app.curriculo,
    hasCertificado: !!app.certificado,
    recruiterNotes: app.recruiterNotes
  }));

  // Sort by created date descending
  summaries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(summaries);
});

// 3. Get Single Application Details (including files)
app.get('/api/applications/:id', authenticateAdmin, (req, res) => {
  const app = applications.find(a => a.id === req.params.id);
  if (!app) {
    return res.status(404).json({ error: 'Candidatura não encontrada.' });
  }
  res.json(app);
});

// 4. Update Application Status and Notes
app.patch('/api/applications/:id', authenticateAdmin, (req, res) => {
  const index = applications.findIndex(a => a.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Candidatura não encontrada.' });
  }

  const { status, recruiterNotes } = req.body;
  
  if (status) {
    applications[index].status = status;
  }
  if (recruiterNotes !== undefined) {
    applications[index].recruiterNotes = recruiterNotes;
  }

  saveApplications(applications);
  res.json({ message: 'Candidatura atualizada com sucesso!', application: applications[index] });
});

// 4.5. Clear All Applications (Zerar Estatísticas / Dados)
app.delete('/api/applications', authenticateAdmin, (req, res) => {
  applications = [];
  saveApplications(applications);
  res.json({ message: 'Todas as candidaturas foram excluídas e as estatísticas foram zeradas.' });
});

// 5. Auth Login
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Palavra-passe é obrigatória.' });
  }
  
  if (password === ADMIN_PASS) {
    return res.json({ success: true, token: ADMIN_PASS });
  } else {
    return res.status(401).json({ error: 'Palavra-passe inválida. Tente novamente.' });
  }
});

// 6. Download / View File Endpoint
app.get('/api/applications/:id/file/:fileType', authenticateAdmin, (req, res) => {
  const { id, fileType } = req.params;
  const app = applications.find(a => a.id === id);
  if (!app) {
    return res.status(404).json({ error: 'Candidatura não encontrada.' });
  }

  const fileData = (app as any)[fileType];
  if (!fileData || !fileData.base64) {
    return res.status(404).json({ error: 'Ficheiro não encontrado nesta candidatura.' });
  }

  try {
    // base64 format: data:MIME;base64,DATA_STRING
    const parts = fileData.base64.split(';base64,');
    const mimeType = parts[0].replace('data:', '') || fileData.type || 'application/octet-stream';
    const base64Data = parts[1];
    const buffer = Buffer.from(base64Data, 'base64');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileData.name)}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Error serving file:', err);
    res.status(500).json({ error: 'Erro ao processar ficheiro para download.' });
  }
});

// Vite Middleware for development OR static asset serving for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
