const transaccionModel = require("../models/transaccionModel");

async function listarTransacciones(req, res) {
  try {
    const transacciones = await transaccionModel.obtenerTodas();
    res.status(200).json(transacciones);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function obtenerTransaccion(req, res) {
  try {
    const id = Number(req.params.id);
    const transaccion = await transaccionModel.obtenerPorId(id);
    if (!transaccion) {
      return res.status(404).json({ error: "Transaccion no encontrada" });
    }
    res.status(200).json(transaccion);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function crearTransaccion(req, res) {
  try {
    const datos = { ...req.body };
    if ((datos.monto ?? 0) < 0) {
      return res.status(400).json({ error: "El monto no puede ser negativo" });
    }
    datos.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null;
    const nueva = await transaccionModel.crear(datos);
    res.status(201).json(nueva);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function actualizarTransaccion(req, res) {
  try {
    const id = Number(req.params.id);
    const datos = { ...req.body };
    if ((datos.monto ?? 0) < 0) {
      return res.status(400).json({ error: "El monto no puede ser negativo" });
    }
    if ("usuarioId" in datos) {
      datos.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null;
    }
    const actualizada = await transaccionModel.actualizar(id, datos);
    res.status(200).json(actualizada);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function eliminarTransaccion(req, res) {
  try {
    const id = Number(req.params.id);
    await transaccionModel.eliminar(id);
    res.status(200).json({ mensaje: "Transaccion eliminada" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

module.exports = {
  listarTransacciones,
  obtenerTransaccion,
  crearTransaccion,
  actualizarTransaccion,
  eliminarTransaccion,
};
