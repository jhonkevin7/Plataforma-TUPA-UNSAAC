const router = require('express').Router();
const authController = require('../controllers/authController');
const { requiereAuth } = require('../middleware/auth');

router.post('/login', authController.login);
if (process.env.NODE_ENV !== 'production') router.post('/register', authController.register);
router.get('/me', requiereAuth, authController.perfil);

module.exports = router;
