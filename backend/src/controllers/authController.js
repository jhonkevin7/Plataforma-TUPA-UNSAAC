const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Usuario, Dependencia } = require('../models');

function firmarToken(usuario) {
  return jwt.sign(
    {
      id_usuario: usuario.id_usuario,
      version_sesion: usuario.version_sesion,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      email: usuario.email,
      rol: usuario.rol,
      id_dependencia: usuario.id_dependencia,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

/** POST /api/auth/login  { email, password, rolEsperado } */
exports.login = async (req, res) => {
  try {
    const { email, password, rolEsperado } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Correo y contraseña son obligatorios.' });
    }

    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ error: 'Credenciales inválidas o usuario inactivo.' });
    }

    const passwordOk = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    // Si el modal pidió un rol específico (estudiante/docente/admin), lo validamos
    if (rolEsperado) {
      const grupo = {
        estudiante: ['estudiante'],
        docente: ['docente'],
        admin: ['admin', 'superadmin'],
      }[rolEsperado];
      if (grupo && !grupo.includes(usuario.rol)) {
        return res.status(403).json({
          error: `Esta cuenta no corresponde al tipo de acceso "${rolEsperado}". Verifica el tipo de acceso seleccionado.`,
        });
      }
    }

    const token = firmarToken(usuario);
    res.json({
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        email: usuario.email,
        dni: usuario.dni,
        codigo_univ: usuario.codigo_univ,
        rol: usuario.rol,
        id_dependencia: usuario.id_dependencia,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno al iniciar sesión.' });
  }
};

/** POST /api/auth/register  (autoregistro de estudiante/docente) */
exports.register = async (req, res) => {
  try {
    const { nombres, apellidos, dni, email, telefono, codigo_univ, password, rol } = req.body;
    if (!nombres || !apellidos || !email || !password) {
      return res.status(400).json({ error: 'Faltan campos obligatorios.' });
    }
    if (!email.endsWith('@unsaac.edu.pe')) {
      return res.status(400).json({ error: 'Debe usar su correo institucional @unsaac.edu.pe' });
    }
    const existente = await Usuario.findOne({ where: { email } });
    if (existente) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });

    const password_hash = await bcrypt.hash(password, 10);
    const rolFinal = ['estudiante', 'docente'].includes(rol) ? rol : 'estudiante';

    const usuario = await Usuario.create({
      nombres, apellidos, dni, email, telefono, codigo_univ, password_hash, rol: rolFinal,
    });

    const token = firmarToken(usuario);
    res.status(201).json({
      token,
      usuario: {
        id_usuario: usuario.id_usuario, nombres, apellidos, email, dni, codigo_univ, rol: rolFinal,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno al registrar usuario.' });
  }
};

/** GET /api/auth/me */
exports.perfil = async (req, res) => {
  const usuario = await Usuario.findByPk(req.user.id_usuario, {
    include: [{ model: Dependencia, as: 'dependencia' }],
    attributes: { exclude: ['password_hash', 'version_sesion'] },
  });
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json(usuario);
};
