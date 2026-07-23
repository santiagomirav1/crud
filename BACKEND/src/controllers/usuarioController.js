const usuarioModel = require("../models/usuarioModel");

async function listarUsuarios(req, res) {
  try {
    const usuarios = await usuarioModel.obtenerTodos();
    res.status(200).json(usuarios);
  } catch (error) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
}

async function crearUsuario(req, res) {
  try {
    const datos = req.body;
    if (!datos.nombre || !datos.correo || !datos.password) {
      return res.status(400).json({ error: "nombre, correo y password son obligatorios" });
    }
    const nuevo = await usuarioModel.crear(datos);
    res.status(201).json(nuevo);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function actualizarUsuario(req, res) {
  try {
    const id = Number(req.params.id);
    const datos = req.body;
    if (!datos.nombre || !datos.correo) {
      return res.status(400).json({ error: "nombre y correo son obligatorios" });
    }
    const actualizado = await usuarioModel.actualizar(id, datos);
    res.status(200).json(actualizado);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function eliminarUsuario(req, res) {
  try {
    const id = Number(req.params.id);
    await usuarioModel.eliminar(id);
    res.status(200).json({ mensaje: "Usuario eliminado" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

module.exports = {
  listarUsuarios,
  obtenerUsuario,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario,
};
