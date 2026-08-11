require("dotenv").config();
const express = require("express");
const cors = require("cors");

const transaccionRoutes = require("./routes/transaccionRoutes");
const usuarioRoutes = require("./routes/usuarioRoutes");
const bancoRoutes = require("./routes/bancoRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/transacciones", transaccionRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/bancos", bancoRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
