const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const usuarioModel = require("../models/usuarioModel");
const { manejarErrorControlador } = require("../utils/prismaError");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "sistema-crud-secret";
const ADMIN_KEY = process.env.ADMIN_KEY || "ADMIN123";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Intenta de nuevo en unos minutos." },
});

router.use(authLimiter);

router.post("/registro", async (req, res) => {
  try {
    const { nombre, correo, password, rol, adminKey } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({ error: "nombre, correo y password son obligatorios" });
    }

    const existente = await usuarioModel.obtenerPorCorreo(correo, false);
    if (existente) {
      return res.status(409).json({ error: "El correo ya está registrado" });
    }

    const esAdmin = rol === "admin";
    if (esAdmin && adminKey !== ADMIN_KEY) {
      return res.status(403).json({ error: "La clave de administrador es incorrecta" });
    }

    const nuevo = await usuarioModel.crear({
      nombre,
      correo,
      password,
      rol: esAdmin ? "admin" : "usuario",
      primerLogin: true,
    });

    const token = jwt.sign({ id: nuevo.id, correo: nuevo.correo, rol: nuevo.rol }, JWT_SECRET, { expiresIn: "8h" });

    res.status(201).json({ token, usuario: nuevo });
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo completar la solicitud" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { correo, password } = req.body;
    if (!correo || !password) {
      return res.status(400).json({ error: "correo y password son obligatorios" });
    }

    const usuario = await usuarioModel.obtenerPorCorreo(correo, true);
    if (!usuario) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const token = jwt.sign({ id: usuario.id, correo: usuario.correo, rol: usuario.rol }, JWT_SECRET, { expiresIn: "8h" });
    const { password: _password, ...usuarioSinPassword } = usuario;
    res.status(200).json({ token, usuario: usuarioSinPassword });
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo completar la solicitud" });
  }
});

router.post("/cambiar-password", async (req, res) => {
  try {
    const { correo, passwordActual, passwordNueva } = req.body;
    if (!correo || !passwordActual || !passwordNueva) {
      return res.status(400).json({ error: "correo, passwordActual y passwordNueva son obligatorios" });
    }

    const usuario = await usuarioModel.obtenerPorCorreo(correo, true);
    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const passwordValido = await bcrypt.compare(passwordActual, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ error: "La contraseña actual es incorrecta" });
    }

    await usuarioModel.actualizar(usuario.id, {
      nombre: usuario.nombre,
      correo: usuario.correo,
      password: passwordNueva,
      rol: usuario.rol,
    });
    const actualizado = await usuarioModel.cambiarPrimerLogin(usuario.id, false);

    res.status(200).json({ mensaje: "Contraseña actualizada", usuario: actualizado });
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackMensaje: "No se pudo completar la solicitud" });
  }
});

module.exports = router;
