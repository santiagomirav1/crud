const db = require("../db");

const BANCO_SELECT = { id: true, nombreBanco: true };

async function obtenerTodos() {
  return db.banco.findMany({ orderBy: { id: "desc" }, select: BANCO_SELECT });
}

async function obtenerBancoPorId(id) {
  return db.banco.findUnique({ where: { id }, select: BANCO_SELECT });
}

async function crear(datos) {
  return db.banco.create({
    data: { nombreBanco: datos.nombreBanco },
    select: BANCO_SELECT,
  });
}

async function actualizar(id, datos) {
  return db.banco.update({
    where: { id },
    data: { nombreBanco: datos.nombreBanco },
    select: BANCO_SELECT,
  });
}

async function eliminar(id) {
  return db.banco.delete({ where: { id }, select: BANCO_SELECT });
}

module.exports = { obtenerTodos, obtenerBancoPorId, crear, actualizar, eliminar };