const express = require("express");
const controller = require("../controllers/transaccionController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, controller.listarTransacciones);
router.get("/:id", authMiddleware, controller.obtenerTransaccion);
router.post("/", authMiddleware, controller.crearTransaccion);
router.put("/:id", authMiddleware, controller.actualizarTransaccion);
router.delete("/:id", authMiddleware, controller.eliminarTransaccion);

module.exports = router;
