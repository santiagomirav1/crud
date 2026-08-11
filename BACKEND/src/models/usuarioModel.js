const bcrypt = require("bcryptjs");
const db = require("../db");

const SALT_ROUNDS = 10;
const BANCO_SELECT = { id: true, nombreBanco: true };
const USUARIO_PUBLIC_SELECT = {
  id: true,
  nombre: true,
  correo: true,
  rol: true,
  primerLogin: true,
  bancoId: true,
  banco: { select: BANCO_SELECT },
};
const USUARIO_AUTH_SELECT = {
  ...USUARIO_PUBLIC_SELECT,
  password: true,
};

async function obtenerTodos() {
  return db.usuario.findMany({ orderBy: { id: "desc" }, select: USUARIO_PUBLIC_SELECT });
}

async function obtenerUsuarioPorId(id) {
  return db.usuario.findUnique({ where: { id }, select: USUARIO_PUBLIC_SELECT });
}

async function crear(datos) {
  const password = await bcrypt.hash(datos.password, SALT_ROUNDS);
  return db.usuario.create({
    data: {
      nombre: datos.nombre,
      correo: datos.correo,
      password,
      rol: datos.rol || "usuario",
      primerLogin: datos.primerLogin ?? true,
      bancoId: datos.bancoId ? Number(datos.bancoId) : null,
    },
    select: USUARIO_PUBLIC_SELECT,
  });
}

async function actualizar(id, datos) {
  const data = { nombre: datos.nombre, correo: datos.correo, rol: datos.rol };
  if (datos.password) {
    data.password = await bcrypt.hash(datos.password, SALT_ROUNDS);
  }
  if ("bancoId" in datos) {
    data.bancoId = datos.bancoId ? Number(datos.bancoId) : null;
  }
  return db.usuario.update({ where: { id }, data, select: USUARIO_PUBLIC_SELECT });
}

async function eliminar(id) {
  return db.usuario.delete({ where: { id }, select: USUARIO_PUBLIC_SELECT });
}

async function obtenerPorCorreo(correo, includePassword = false) {
  return db.usuario.findUnique({
    where: { correo },
    select: includePassword ? USUARIO_AUTH_SELECT : USUARIO_PUBLIC_SELECT,
  });
}

async function cambiarPrimerLogin(id, primerLogin) {
  return db.usuario.update({ where: { id }, data: { primerLogin }, select: USUARIO_PUBLIC_SELECT });
}

module.exports = {
  obtenerTodos,
  obtenerUsuarioPorId,
  crear,
  actualizar,
  eliminar,
  obtenerPorCorreo,
  cambiarPrimerLogin,
};
