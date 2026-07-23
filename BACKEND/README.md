# BACKEND — API en capas (Express + Prisma)

Este es un servidor **independiente**. No sabe que existe un frontend: solo recibe peticiones
HTTP y responde con JSON. Reutiliza **la misma base de datos MySQL** que creamos en la
[Semana 3 (`Mysql_Prisma`)](../../Semana_3/Mysql_Prisma/README.md): el mismo contenedor Docker
`empresa`, la misma base `empresa_db`, la misma tabla `Transaccion`.

---

## La arquitectura en capas (explicada simple)

Cuando llega una petición, pasa por 3 capas, cada una con **una sola responsabilidad**:

```
routes/          →  controllers/        →  models/
"las puertas"       "el cerebro"            "quien le habla a la base de datos"

¿Qué URL es?        ¿Qué hay que hacer?     Ejecuta el CRUD contra Prisma
¿Qué método HTTP?    ¿Es un dato válido?     (findMany, create, update, delete)
```

1. **`src/routes/transaccionRoutes.js`** — define las URLs (`/api/transacciones/...`) y el método
   HTTP (GET, POST, PUT, DELETE). No tiene lógica: solo recibe la petición y se la pasa al
   controller correcto.
2. **`src/controllers/transaccionController.js`** — tiene la lógica de negocio: valida los datos
   (por ejemplo, que `monto` no sea negativo), atrapa errores con `try/catch` y decide qué código
   HTTP responder (200 OK, 201 Creado, 400 Error, 404 No encontrado).
3. **`src/models/transaccionModel.js`** — es la **única** capa que importa el cliente de Prisma
   (`src/db.js`). Solo sabe hacer CRUD contra la tabla `Transaccion`. Si mañana cambiamos de MySQL
   a otra base de datos, solo se toca este archivo.

`src/server.js` es el punto de arranque: crea la aplicación Express, activa CORS (para que el
navegador donde corre el frontend, en otro puerto, pueda llamar a esta API), lee el JSON del
`body` de las peticiones y registra las rutas.

---

## Endpoints disponibles

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/transacciones/` | Lista todas las transacciones (incluye el `usuario` asociado, si tiene) |
| GET | `/api/transacciones/<id>` | Obtiene una transacción por id |
| POST | `/api/transacciones/` | Crea una transacción (body JSON: `codigo`, `tipo`, `monto`, `impacto`, `usuarioId` opcional) |
| PUT | `/api/transacciones/<id>` | Actualiza una transacción existente |
| DELETE | `/api/transacciones/<id>` | Elimina una transacción |
| GET | `/api/usuarios/` | Lista todos los usuarios (nunca expone `password`) |
| GET | `/api/usuarios/<id>` | Obtiene un usuario por id |
| POST | `/api/usuarios/` | Crea un usuario (body JSON: `nombre`, `correo`, `password`) |
| PUT | `/api/usuarios/<id>` | Actualiza un usuario (si `password` viene vacío, se conserva la anterior) |
| DELETE | `/api/usuarios/<id>` | Elimina un usuario (sus transacciones quedan `usuarioId = null`, no se borran) |

Un `Usuario` puede tener muchas `Transaccion` (relación 1-N vía `usuarioId`). Es opcional: una
transacción puede existir sin usuario asignado ("Sin asignar" en el frontend). Las contraseñas se
guardan hasheadas con `bcryptjs`, nunca en texto plano ni en las respuestas de la API.

---

## Requisitos previos

1. **Docker Desktop** instalado y abierto — <https://www.docker.com/products/docker-desktop/>
2. **Node.js (LTS)** — <https://nodejs.org/>
3. El contenedor `empresa` de la Semana 3 ya debe existir (se creó allá). Si no lo tienes,
   créalo siguiendo el [README de `Mysql_Prisma`](../../Semana_3/Mysql_Prisma/README.md).

---

## Paso 0 — Enciende la base de datos

```powershell
docker start empresa
```

> Espera unos 10-20 segundos: MySQL tarda un poco en estar listo.

---

## Paso 1 — Instala las dependencias de Node

Parado **dentro de la carpeta `BACKEND`**:

```powershell
cd "MisProyectosPython\Proyecto_Completo\BACKEND"
npm install
```

---

## Paso 2 — Genera el cliente de Prisma

```powershell
npx prisma generate
npx prisma db push
```

Como es la **misma base** de la Semana 3, verás *"The database is already in sync with the
Prisma schema"* — es normal, solo está generando el cliente de JavaScript para este proyecto.

---

## Paso 3 — Enciende el servidor

```powershell
npm run dev
```

Verás `Servidor escuchando en http://localhost:5000`. Déjalo corriendo en esta terminal — este es
**un servidor aparte**, no depende del frontend para funcionar. Puedes probarlo directamente:

```powershell
curl http://localhost:5000/api/transacciones/
```

Deberías ver las 4 transacciones (`T001`–`T004`) que ya existían desde la Semana 3.

> `npm run dev` usa `nodemon`, que reinicia el servidor solo cada vez que guardas un archivo.
> Si prefieres el modo sin recarga automática, usa `npm start`.

---

## Resumen rápido (copiar y pegar)

```powershell
docker start empresa
cd "MisProyectosPython\Proyecto_Completo\BACKEND"
npm install
npx prisma generate
npx prisma db push
npm run dev
```

---

## Archivos de esta carpeta

| Archivo/carpeta | Para qué sirve |
|---|---|
| `prisma/schema.prisma` | Define la conexión a MySQL y la forma de las tablas `Transaccion` y `Usuario`, y la relación 1-N entre ellas. |
| `.env` | `DATABASE_URL` — a dónde conectarse (mismo contenedor `empresa`). |
| `src/db.js` | Crea la única instancia del cliente de Prisma que usa todo el backend. |
| `src/models/transaccionModel.js` | Capa de datos: CRUD contra la tabla `Transaccion` (incluye el `usuario` relacionado). |
| `src/models/usuarioModel.js` | Capa de datos: CRUD contra la tabla `Usuario`, hasheando `password` con `bcryptjs`. |
| `src/controllers/transaccionController.js` | Capa de lógica: validaciones, manejo de errores, códigos de respuesta. |
| `src/controllers/usuarioController.js` | Capa de lógica: valida `nombre`/`correo`/`password`, maneja errores y códigos de respuesta. |
| `src/routes/transaccionRoutes.js` | Capa de rutas: mapea URLs + métodos HTTP a funciones del controller. |
| `src/routes/usuarioRoutes.js` | Capa de rutas: mapea URLs + métodos HTTP a funciones del controller de usuarios. |
| `src/server.js` | Arranca el servidor Express en el puerto 5000. |

> Como el esquema cambió (se agregó `usuarioId` a `Transaccion`), la primera vez que actualices
> este backend corre `npx prisma db push` de nuevo para sincronizar la base de datos existente.

---

## Problemas comunes

- **`Can't reach database server at localhost:3306`:** el contenedor `empresa` no está corriendo.
  Ejecuta `docker start empresa` y espera ~15 segundos.
- **`Environment variable not found: DATABASE_URL`:** corre los comandos **dentro** de la carpeta
  `BACKEND` (donde está el `.env`).
- **`Cannot find module '@prisma/client'`:** corre `npm install` y luego `npx prisma generate`
  antes de `npm run dev`.
