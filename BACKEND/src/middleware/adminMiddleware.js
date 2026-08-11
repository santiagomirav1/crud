function adminMiddleware(req, res, next) {
  if (req.user?.rol !== "admin") {
    return res.status(403).json({ error: "Requiere permisos de administrador" });
  }
  next();
}

module.exports = adminMiddleware;
