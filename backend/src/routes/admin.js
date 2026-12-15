const router = require('express').Router();
const adminController = require('../controllers/adminController');
const dependencias = require('../controllers/dependenciaController');
const tupa = require('../controllers/tupaAdminController');
const usuarios = require('../controllers/usuarioAdminController');
const { requiereAuth, requiereRol } = require('../middleware/auth');

router.use(requiereAuth, requiereRol('admin', 'superadmin'));
router.use('/usuarios', requiereRol('superadmin'));
router.get('/usuarios', usuarios.listar);
router.post('/usuarios', usuarios.guardar);
router.put('/usuarios/:id', usuarios.guardar);
router.patch('/usuarios/:id/estado', usuarios.estado);
router.patch('/usuarios/:id/password', usuarios.password);

router.use(['/expedientes', '/kpis', '/pagos'], require('../middleware/alcance'));
router.get('/expedientes', adminController.bandejaExpedientes);
router.get('/kpis', adminController.kpis);
router.patch('/expedientes/:id/estado', adminController.cambiarEstado);
router.patch('/pagos/:id/verificar', adminController.verificarPago);
router.get('/dependencias', dependencias.listar);
router.post('/dependencias', requiereRol('superadmin'), dependencias.guardar);
router.put('/dependencias/:id', requiereRol('superadmin'), dependencias.guardar);
router.patch('/dependencias/:id/estado', requiereRol('superadmin'), dependencias.cambiarEstado);
router.get('/procedimientos', tupa.listar);
router.post('/procedimientos', requiereRol('superadmin'), tupa.guardar);
router.put('/procedimientos/:id', requiereRol('superadmin'), tupa.guardar);
router.patch('/procedimientos/:id/vigencia', requiereRol('superadmin'), tupa.vigencia);
router.put('/procedimientos/:id/requisitos', requiereRol('superadmin'), tupa.requisitos);

module.exports = router;
