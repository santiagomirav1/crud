const bancoModel = require("../models/bancoModel");
const { manejarErrorControlador } = require("../utils/prismaError");

async function listarBancos(req, res) {
    try {
        const bancos = await bancoModel.obtenerTodos();
        res.status(200).json(bancos);
    } catch (error) {
        manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener la lista de bancos" });
    }
}

async function obtenerBanco(req, res) {
    try {
        const id = Number(req.params.id);
        const banco = await bancoModel.obtenerBancoPorId(id);
        if (!banco) {
            return res.status(404).json({ error: "Banco no encontrado" });
        }
        res.status(200).json(banco);
    } catch (error) {
        manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener el banco" });
    }
}

async function crearBanco(req, res) {
    try {
        const datos = { ...req.body };
        if (!datos.nombreBanco || !datos.nombreBanco.trim()) {
            return res.status(400).json({ error: "nombreBanco es obligatorio" });
        }
        const nuevo = await bancoModel.crear(datos);
        res.status(201).json(nuevo);
    } catch (error) {
        manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo crear el banco" });
    }
}

async function actualizarBanco(req, res) {
    try {
        const id = Number(req.params.id);
        const datos = { ...req.body };
        if (!datos.nombreBanco || !datos.nombreBanco.trim()) {
            return res.status(400).json({ error: "nombreBanco es obligatorio" });
        }
        const actualizada = await bancoModel.actualizar(id, datos);
        res.status(200).json(actualizada);
    } catch (error) {
        manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo actualizar el banco" });
    }
}

async function eliminarBanco(req, res) {
    try {
        const id = Number(req.params.id);
        await bancoModel.eliminar(id);
        res.status(200).json({ mensaje: "Banco eliminado" });
    } catch (error) {
        manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo eliminar el banco" });
    }
}

module.exports = {
    listarBancos,
    obtenerBanco,
    crearBanco,
    actualizarBanco,
    eliminarBanco,
}