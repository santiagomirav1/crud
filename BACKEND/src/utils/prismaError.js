const CAMPOS_LEGIBLES = {
  codigo: "código",
  correo: "correo",
  nombreBanco: "nombre de banco",
};

function nombreCampoDesdeConstraint(target) {
  if (Array.isArray(target)) return target[0];
  if (typeof target === "string") {
    const match = target.match(/^[A-Za-z]+_(.+)_key$/);
    return match ? match[1] : target;
  }
  return undefined;
}

function manejarErrorControlador(res, error, opciones = {}) {
  const { fallbackStatus = 400, fallbackMensaje = "No se pudo completar la operación" } = opciones;

  if (error.code === "P2002") {
    const campo = nombreCampoDesdeConstraint(error.meta?.target);
    const etiqueta = CAMPOS_LEGIBLES[campo] || campo || "valor";
    return res.status(409).json({ error: `Ya existe un registro con ese ${etiqueta}` });
  }

  if (error.code === "P2025") {
    return res.status(404).json({ error: "El registro no existe" });
  }

  if (error.code === "P2003") {
    return res.status(400).json({ error: "Referencia inválida: el usuario o banco indicado no existe" });
  }

  return res.status(fallbackStatus).json({ error: fallbackMensaje });
}

module.exports = { manejarErrorControlador };
