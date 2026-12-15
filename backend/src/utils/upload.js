const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  },
});

const ALLOWED = require('./requisitos').formatos.map(f => '.' + f.toLowerCase());

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB total por archivo (según guía TUPA)
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED.includes(ext)) cb(null, true);
    else cb(new Error(`Formato no permitido: ${ext}. Use PDF, ZIP, RAR, XLS(X), DOC(X), JPG o PNG.`));
  },
});

module.exports = upload;
