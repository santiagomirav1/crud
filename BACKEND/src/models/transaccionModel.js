const db = require("../db");

const USUARIO_SELECT = { id: true, nombre: true, correo: true };

async function obtenerTodas() {
  return db.transaccion.findMany({
    orderBy: { id: "desc" },
    include: { usuario: { select: USUARIO_SELECT } },
  });
}

async function obtenerPorId(id) {
  return db.transaccion.findUnique({
    where: { id },
    include: { usuario: { select: USUARIO_SELECT } },
  });
}

async function crear(datos) {
  return db.transaccion.create({
    data: datos,
    include: { usuario: { select: USUARIO_SELECT } },
  });
}

async function actualizar(id, datos) {
  return db.transaccion.update({
    where: { id },
    data: datos,
    include: { usuario: { select: USUARIO_SELECT } },
  });
}

async function eliminar(id) {
  return db.transaccion.delete({ where: { id } });
}

module.exports = { obtenerTodas, obtenerPorId, crear, actualizar, eliminar };
