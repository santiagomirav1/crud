const express = require("express");
const controller = require("../controllers/usuarioController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/", authMiddleware, adminMiddleware, controller.listarUsuarios);
router.get("/:id", authMiddleware, adminMiddleware, controller.obtenerUsuario);
router.post("/", authMiddleware, adminMiddleware, controller.crearUsuario);
router.put("/:id", authMiddleware, adminMiddleware, controller.actualizarUsuario);
router.delete("/:id", authMiddleware, adminMiddleware, controller.eliminarUsuario);

module.exports = router;
