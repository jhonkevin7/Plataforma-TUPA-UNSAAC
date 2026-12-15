// El alcance de la sesión prevalece sobre los filtros enviados por el cliente.
module.exports = function alcance(req, res, next) {
  if (req.user.rol === 'superadmin') req.alcance = {};
  else if (req.user.rol === 'admin' && req.user.id_dependencia) {
    req.alcance = { id_dep_actual: req.user.id_dependencia };
  } else {
    return res.status(403).json({ error: 'Se requiere una dependencia asignada.' });
  }
  next();
};
