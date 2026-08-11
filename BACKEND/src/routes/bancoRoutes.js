const express = require('express');
const controller = require('../controllers/bancoController');
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.get('/', authMiddleware, controller.listarBancos);
router.get('/:id', authMiddleware, controller.obtenerBanco);
router.post('/', authMiddleware, adminMiddleware, controller.crearBanco);
router.put('/:id', authMiddleware, adminMiddleware, controller.actualizarBanco);
router.delete('/:id', authMiddleware, adminMiddleware, controller.eliminarBanco);

module.exports = router;