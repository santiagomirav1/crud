const db = require("../db");

const USUARIO_SELECT = { id: true, nombre: true, correo: true };
const BANCO_SELECT = { id: true, nombreBanco: true };

async function obtenerTodas() {
  return db.transaccion.findMany({
    orderBy: { id: "desc" },
    include: {
      usuario: { select: USUARIO_SELECT },
      banco: { select: BANCO_SELECT },
    },
  });
}

async function obtenerPorUsuario(usuarioId) {
  return db.transaccion.findMany({
    where: { usuarioId },
    orderBy: { id: "desc" },
    include: {
      usuario: { select: USUARIO_SELECT },
      banco: { select: BANCO_SELECT },
    },
  });
}

async function obtenerPorId(id) {
  return db.transaccion.findUnique({
    where: { id },
    include: {
      usuario: { select: USUARIO_SELECT },
      banco: { select: BANCO_SELECT },
    },
  });
}

async function crear(datos) {
  const data = {
    codigo: datos.codigo,
    tipo: datos.tipo,
    monto: datos.monto,
    impacto: datos.impacto,
    usuarioId: datos.usuarioId ? Number(datos.usuarioId) : null,
    bancoId: datos.bancoId ? Number(datos.bancoId) : null,
  };

  return db.transaccion.create({
    data,
    include: {
      usuario: { select: USUARIO_SELECT },
      banco: { select: BANCO_SELECT },
    },
  });
}

async function actualizar(id, datos) {
  const data = {};
  if (datos.codigo !== undefined) data.codigo = datos.codigo;
  if (datos.tipo !== undefined) data.tipo = datos.tipo;
  if (datos.monto !== undefined) data.monto = datos.monto;
  if (datos.impacto !== undefined) data.impacto = datos.impacto;
  if (datos.usuarioId !== undefined) data.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null;
  if (datos.bancoId !== undefined) data.bancoId = datos.bancoId ? Number(datos.bancoId) : null;

  return db.transaccion.update({
    where: { id },
    data,
    include: {
      usuario: { select: USUARIO_SELECT },
      banco: { select: BANCO_SELECT },
    },
  });
}

async function eliminar(id) {
  return db.transaccion.delete({ where: { id } });
}

module.exports = { obtenerTodas, obtenerPorUsuario, obtenerPorId, crear, actualizar, eliminar };
