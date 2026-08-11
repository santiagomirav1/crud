const bcrypt = require("bcryptjs");
const db = require("../db");

async function main() {
  const correo = "admin@sistema.com";
  const existente = await db.usuario.findUnique({ where: { correo } });
  if (existente) {
    console.log("El usuario administrador ya existe");
    return;
  }

  const password = await bcrypt.hash("Admin123!", 10);
  const admin = await db.usuario.create({
    data: {
      nombre: "Administrador",
      correo,
      password,
      rol: "admin",
      primerLogin: true,
    },
  });

  console.log("Administrador creado:", admin.correo);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
