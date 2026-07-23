# BACKEND — API en capas (Express + Prisma)

Este es un servidor **independiente**. No sabe que existe un frontend: solo recibe peticiones
HTTP y responde con JSON. Se conecta a una base de datos MySQL corriendo en un contenedor Docker
llamado `empresa`, con la base `empresa_db`, que contiene las tablas `Transaccion` y `Usuario`.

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

---

## Paso 0 — Enciende la base de datos

Si es la **primera vez** que trabajas en esta máquina, el contenedor `empresa` todavía no existe.
Créalo con:

```powershell
docker run --name empresa -e MYSQL_ROOT_PASSWORD=12345 -e MYSQL_DATABASE=empresa_db -p 3306:3306 -d mysql:8
```

Esto crea el contenedor, la base `empresa_db` y expone MySQL en el puerto 3306 (los mismos
valores que espera `DATABASE_URL` en `.env`). Solo hace falta correrlo **una vez por máquina**.

Las siguientes veces (o si ya lo creaste antes), solo enciéndelo:

```powershell
docker start empresa
```

> Espera unos 10-20 segundos: MySQL tarda un poco en estar listo.

---

## Paso 1 — Instala las dependencias de Node

Parado **dentro de la carpeta `BACKEND`**:

```powershell
cd "SISTEMA_CRUD\BACKEND"
npm install
```

---

## Paso 2 — Genera el cliente de Prisma

```powershell
npx prisma generate
npx prisma db push
```

Si la base ya estaba sincronizada verás *"The database is already in sync with the Prisma
schema"* — es normal, solo está generando el cliente de JavaScript para este proyecto.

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

Si la base está recién creada, verás un array vacío `[]` — normal, todavía no has creado
ninguna transacción. Créalas desde el frontend o con `curl -X POST`.

> `npm run dev` usa `nodemon`, que reinicia el servidor solo cada vez que guardas un archivo.
> Si prefieres el modo sin recarga automática, usa `npm start`.

---

## Resumen rápido (copiar y pegar)

```powershell
docker start empresa
cd "SISTEMA_CRUD\BACKEND"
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

- **`docker: Error response from daemon: Conflict. The container name "/empresa" is already in
  use`:** el contenedor ya existe, no necesitas crearlo de nuevo. Solo corre `docker start empresa`.
- **`Can't reach database server at localhost:3306`:** el contenedor `empresa` no está corriendo.
  Ejecuta `docker start empresa` y espera ~15 segundos.
- **`Environment variable not found: DATABASE_URL`:** corre los comandos **dentro** de la carpeta
  `BACKEND` (donde está el `.env`).
- **`Cannot find module '@prisma/client'`:** corre `npm install` y luego `npx prisma generate`
  antes de `npm run dev`.
