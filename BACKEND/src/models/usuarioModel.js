const bcrypt = require("bcryptjs");
const db = require("../db");

const SALT_ROUNDS = 10;
const USUARIO_SELECT = { id: true, nombre: true, correo: true };

async function obtenerTodos() {
  return db.usuario.findMany({ orderBy: { id: "desc" }, select: USUARIO_SELECT });
}

async function obtenerUsuarioPorId(id) {
  return db.usuario.findUnique({ where: { id }, select: USUARIO_SELECT });
}

async function crear(datos) {
  const password = await bcrypt.hash(datos.password, SALT_ROUNDS);
  return db.usuario.create({
    data: { nombre: datos.nombre, correo: datos.correo, password },
    select: USUARIO_SELECT,
  });
}

async function actualizar(id, datos) {
  const data = { nombre: datos.nombre, correo: datos.correo };
  if (datos.password) {
    data.password = await bcrypt.hash(datos.password, SALT_ROUNDS);
  }
  return db.usuario.update({ where: { id }, data, select: USUARIO_SELECT });
}

async function eliminar(id) {
  return db.usuario.delete({ where: { id }, select: USUARIO_SELECT });
}

module.exports = { obtenerTodos, obtenerUsuarioPorId, crear, actualizar, eliminar };
