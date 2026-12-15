const router = require('express').Router();
const tramiteController = require('../controllers/tramiteController');
const { verificarTokenOpcional, requiereAuth } = require('../middleware/auth');
const upload = require('../utils/upload');

// Registro de un nuevo trámite (wizard) - público u autenticado
router.post('/', verificarTokenOpcional, upload.array('documentos', 10), tramiteController.crear);

// Seguimiento público por código
router.get('/seguimiento/:codigo', tramiteController.seguimiento);

// Trámites y notificaciones del usuario logueado
router.get('/mis-tramites', requiereAuth, tramiteController.misTramites);
router.get('/mis-notificaciones', requiereAuth, tramiteController.misNotificaciones);

module.exports = router;
