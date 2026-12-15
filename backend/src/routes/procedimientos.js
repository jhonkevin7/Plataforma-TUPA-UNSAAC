const router = require('express').Router();
const procedimientoController = require('../controllers/procedimientoController');

router.get('/', procedimientoController.listar);
router.get('/:id', procedimientoController.obtener);

module.exports = router;
