const router = require('express').Router();
const { getEstadoServicio } = require('../controllers/statusController');

router.get('/', getEstadoServicio);

module.exports = router;
