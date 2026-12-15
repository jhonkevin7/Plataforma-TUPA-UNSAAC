const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const app = express();

const produccion = process.env.NODE_ENV === 'production';
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!produccion) app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origen no permitido por CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (!produccion) app.use(morgan('dev'));
app.disable('x-powered-by');

app.get('/api/health', (req, res) => res.json({ ok: true, servicio: 'PLADDES API', hora: new Date() }));

app.use('/api/status', require('./routes/status'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/procedimientos', require('./routes/procedimientos'));
app.use('/api/tramites', require('./routes/tramites'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/reportes', require('./routes/reportes'));

if (produccion) {
  const web = path.resolve(__dirname, '../../frontend/dist');
  app.use(express.static(web));
  app.get(/^\/(?!api(?:\/|$)|uploads(?:\/|$)|assets(?:\/|$)).*/, (req, res) => {
    res.sendFile(path.join(web, 'index.html'));
  });
}

// Manejador de errores (incluye errores de Multer: tamaño/formato de archivo)
app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  console.error(produccion ? err.name : err);
  res.status(status).json({ error: produccion && status >= 500 ? 'Error interno del servidor.' : err.message });
});

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

module.exports = app;
