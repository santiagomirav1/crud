const express = require("express");
const controller = require("../controllers/usuarioController");

const router = express.Router();

router.get("/", controller.listarUsuarios);
router.get("/:id", controller.obtenerUsuario);
router.post("/", controller.crearUsuario);
router.put("/:id", controller.actualizarUsuario);
router.delete("/:id", controller.eliminarUsuario);

module.exports = router;
