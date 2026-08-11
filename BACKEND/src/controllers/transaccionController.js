const transaccionModel = require("../models/transaccionModel");
const { manejarErrorControlador } = require("../utils/prismaError");

async function listarTransacciones(req, res) {
  try {
    const esAdmin = req.user?.rol === "admin";
    const transacciones = esAdmin
      ? await transaccionModel.obtenerTodas()
      : await transaccionModel.obtenerPorUsuario(req.user?.id);
    res.status(200).json(transacciones);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener la lista de transacciones" });
  }
}

async function obtenerTransaccion(req, res) {
  try {
    const id = Number(req.params.id);
    const transaccion = await transaccionModel.obtenerPorId(id);
    if (!transaccion) {
      return res.status(404).json({ error: "Transaccion no encontrada" });
    }

    const esAdmin = req.user?.rol === "admin";
    if (!esAdmin && transaccion.usuarioId !== req.user?.id) {
      return res.status(403).json({ error: "No tienes permiso para ver esta transacción" });
    }

    res.status(200).json(transaccion);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener la transacción" });
  }
}

async function crearTransaccion(req, res) {
  try {
    const datos = { ...req.body };
    if ((datos.monto ?? 0) < 0) {
      return res.status(400).json({ error: "El monto no puede ser negativo" });
    }

    if (!req.user || req.user.rol !== "admin") {
      datos.usuarioId = req.user?.id ? Number(req.user.id) : null;
      datos.bancoId = datos.bancoId ? Number(datos.bancoId) : null;
    } else {
      datos.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null;
      datos.bancoId = datos.bancoId ? Number(datos.bancoId) : null;
    }

    const nueva = await transaccionModel.crear(datos);
    res.status(201).json(nueva);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo crear la transacción" });
  }
}

async function actualizarTransaccion(req, res) {
  try {
    if (!req.user || req.user.rol !== "admin") {
      return res.status(403).json({ error: "No tienes permiso para modificar transacciones" });
    }

    const id = Number(req.params.id);
    const datos = { ...req.body };
    if ((datos.monto ?? 0) < 0) {
      return res.status(400).json({ error: "El monto no puede ser negativo" });
    }
    if ("usuarioId" in datos) {
      datos.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null;
    }
    if ("bancoId" in datos) {
      datos.bancoId = datos.bancoId ? Number(datos.bancoId) : null;
    }
    const actualizada = await transaccionModel.actualizar(id, datos);
    res.status(200).json(actualizada);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo actualizar la transacción" });
  }
}

async function eliminarTransaccion(req, res) {
  try {
    if (!req.user || req.user.rol !== "admin") {
      return res.status(403).json({ error: "No tienes permiso para eliminar transacciones" });
    }

    const id = Number(req.params.id);
    await transaccionModel.eliminar(id);
    res.status(200).json({ mensaje: "Transaccion eliminada" });
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo eliminar la transacción" });
  }
}

module.exports = {
  listarTransacciones,
  obtenerTransaccion,
  crearTransaccion,
  actualizarTransaccion,
  eliminarTransaccion,
};
