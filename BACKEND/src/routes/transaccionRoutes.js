const express = require("express");
const controller = require("../controllers/transaccionController");

const router = express.Router();

router.get("/", controller.listarTransacciones);
router.get("/:id", controller.obtenerTransaccion);
router.post("/", controller.crearTransaccion);
router.put("/:id", controller.actualizarTransaccion);
router.delete("/:id", controller.eliminarTransaccion);

module.exports = router;
