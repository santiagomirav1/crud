const usuarioModel = require("../models/usuarioModel");
const { manejarErrorControlador } = require("../utils/prismaError");

async function listarUsuarios(req, res) {
  try {
    const usuarios = await usuarioModel.obtenerTodos();
    res.status(200).json(usuarios);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener la lista de usuarios" });
  }
}

async function obtenerUsuario(req, res) {
  try {
    const id = Number(req.params.id);
    const usuario = await usuarioModel.obtenerUsuarioPorId(id);
    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    res.status(200).json(usuario);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener el usuario" });
  }
}

async function crearUsuario(req, res) {
  try {
    const datos = {
      ...req.body,
      bancoId: req.body.bancoId ? Number(req.body.bancoId) : null,
    };
    if (!datos.nombre || !datos.correo || !datos.password) {
      return res.status(400).json({ error: "nombre, correo y password son obligatorios" });
    }
    const nuevo = await usuarioModel.crear(datos);
    res.status(201).json(nuevo);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo crear el usuario" });
  }
}

async function actualizarUsuario(req, res) {
  try {
    const id = Number(req.params.id);
    const datos = {
      ...req.body,
      bancoId: req.body.bancoId !== undefined ? (req.body.bancoId ? Number(req.body.bancoId) : null) : undefined,
    };
    if (!datos.nombre || !datos.correo) {
      return res.status(400).json({ error: "nombre y correo son obligatorios" });
    }
    const actualizado = await usuarioModel.actualizar(id, datos);
    res.status(200).json(actualizado);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo actualizar el usuario" });
  }
}

async function eliminarUsuario(req, res) {
  try {
    const id = Number(req.params.id);
    await usuarioModel.eliminar(id);
    res.status(200).json({ mensaje: "Usuario eliminado" });
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo eliminar el usuario" });
  }
}

module.exports = {
  listarUsuarios,
  obtenerUsuario,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario,
};
