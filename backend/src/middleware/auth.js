const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');

/**
 * Verifica el JWT si viene en el header Authorization.
 * No es obligatorio: si no hay token, req.user queda undefined
 * (permite trámites de "Público en General" sin sesión).
 */
function verificarTokenOpcional(req, res, next) {
  if (!req.headers.authorization) return next();
  return requiereAuth(req, res, next);
}

/** Exige sesión válida */
async function requiereAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autenticado. Se requiere iniciar sesión.' });
  }
  const token = header.split(' ')[1];
  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
  try {
    const cuenta = Number.isInteger(datos.id_usuario) && await Usuario.findByPk(datos.id_usuario, {
      attributes: ['id_usuario', 'rol', 'activo', 'id_dependencia', 'version_sesion'],
    });
    if (!cuenta?.activo || cuenta.rol !== datos.rol || cuenta.version_sesion !== (datos.version_sesion ?? 0)) {
      return res.status(401).json({ error: 'Sesión no vigente. Vuelve a iniciar sesión.' });
    }
    req.user = { ...datos, rol: cuenta.rol, id_dependencia: cuenta.id_dependencia };
    next();
  } catch (err) { next(err); }
}

/** Exige uno de los roles indicados */
function requiereRol(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'No autenticado.' });
    if (!roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tiene permisos para esta acción.' });
    }
    next();
  };
}

module.exports = { verificarTokenOpcional, requiereAuth, requiereRol };
