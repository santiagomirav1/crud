# Documentación del proyecto — Sistema CRUD

Este documento explica, archivo por archivo y bloque por bloque, cómo está construido el
proyecto. Se divide en dos grandes secciones que reflejan la estructura real de carpetas:

- **`BACKEND/`** — lógica del servidor: recibe peticiones HTTP, valida datos, habla con la base
  de datos MySQL a través de Prisma y devuelve JSON.
- **`FRONTEND/`** — interfaz: una aplicación React que consume esa API y la muestra en pantalla.

La comunicación entre ambos siempre es la misma cadena, en las dos direcciones:

```
FRONTEND (fetch)  →  BACKEND routes  →  BACKEND controllers  →  BACKEND models  →  Prisma  →  MySQL
FRONTEND (render) ←  JSON            ←  res.json(...)        ←  return ...      ←  Prisma  ←  MySQL
```

---

# 1. BACKEND

Arquitectura en 3 capas + 1 capa transversal:

```
routes/       →  controllers/     →  models/            (+ middleware/, que se ejecuta ANTES del controller)
"las puertas"    "el cerebro"        "quien habla con la BD"

¿Qué URL?        ¿Es válido?         Ejecuta el CRUD
¿Qué método?     ¿Qué status HTTP?   contra Prisma
```

## 1.1 `prisma/schema.prisma`

Archivo **declarativo** (no ejecuta nada): describe la forma de las tablas y a qué base
conectarse. Prisma lo lee para generar el cliente JS (`prisma generate`) y para crear/alterar las
tablas reales en MySQL (`prisma db push`).

**Bloque 1 — Conexión**
```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "mysql"; url = env("DATABASE_URL") }
```
Define que el cliente generado es para JavaScript y que la base es MySQL, leyendo la cadena de
conexión desde `BACKEND/.env` (`DATABASE_URL`). Se conecta con `src/db.js`, que es quien
efectivamente abre esa conexión en tiempo de ejecución.

**Bloque 2 — `model Transaccion`**
```prisma
model Transaccion {
  id        Int      @id @default(autoincrement())
  codigo    String   @unique
  tipo      String
  monto     Int
  impacto   Float
  usuarioId Int?
  usuario   Usuario? @relation(fields: [usuarioId], references: [id], onDelete: SetNull)
  bancoId   Int?
  banco     Banco?   @relation(fields: [bancoId], references: [id], onDelete: SetNull)
}
```
Tabla `Transaccion`. `usuarioId`/`bancoId` son opcionales (`Int?`): una transacción puede existir
sin dueño ni banco. `onDelete: SetNull` significa que si se borra el `Usuario` o el `Banco`
dueño, la transacción **no se borra**, solo queda con esa columna en `null`. Se conecta con
`src/models/transaccionModel.js`, la única capa que consulta esta tabla.

**Bloque 3 — `model Usuario`**
```prisma
model Usuario {
  id            Int           @id @default(autoincrement())
  nombre        String
  correo        String        @unique
  password      String
  rol           String        @default("usuario")
  primerLogin   Boolean       @default(true)
  bancoId       Int?
  banco         Banco?        @relation(fields: [bancoId], references: [id], onDelete: SetNull)
  transacciones Transaccion[]
}
```
Tabla `Usuario`. `correo` es único (no puede haber dos cuentas con el mismo correo). `rol` por
defecto es `"usuario"` (solo se vuelve `"admin"` explícitamente). `password` guarda el **hash**
bcrypt, nunca texto plano. `transacciones` es el lado inverso de la relación 1‑N declarada en
`Transaccion.usuario`. Se conecta con `src/models/usuarioModel.js`.

**Bloque 4 — `model Banco`**
```prisma
model Banco {
  id            Int           @id @default(autoincrement())
  nombreBanco   String
  usuarios      Usuario[]
  transacciones Transaccion[]
}
```
Tabla `Banco`, la más simple: solo un nombre. `usuarios` y `transacciones` son los lados inversos
de las relaciones declaradas en `Usuario.banco` y `Transaccion.banco`. Se conecta con
`src/models/bancoModel.js`.

---

## 1.2 `src/db.js`

```js
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();
module.exports = db;
```
**Bloque único.** Crea **una sola instancia** de `PrismaClient` para todo el backend (patrón
singleton) y la exporta. Todos los `models/*.js` hacen `require("../db")` para reutilizar esta
misma conexión en lugar de abrir una nueva cada vez — esto evita agotar el pool de conexiones de
MySQL.

---

## 1.3 `src/models/` — capa de datos (habla con Prisma)

### `usuarioModel.js`

**Bloque 1 — Constantes de selección**
```js
const SALT_ROUNDS = 10;
const BANCO_SELECT = { id: true, nombreBanco: true };
const USUARIO_PUBLIC_SELECT = { id, nombre, correo, rol, primerLogin, bancoId, banco: {select: BANCO_SELECT} };
const USUARIO_AUTH_SELECT = { ...USUARIO_PUBLIC_SELECT, password: true };
```
Define qué columnas viajan hacia afuera. `USUARIO_PUBLIC_SELECT` **nunca incluye `password`** —
es el shape que se usa en cualquier respuesta normal de la API. `USUARIO_AUTH_SELECT` sí lo
incluye, y se usa **exclusivamente** dentro de este archivo para comparar contraseñas en el login
(nunca se envía tal cual al frontend).

**Bloque 2 — Lecturas** (`obtenerTodos`, `obtenerUsuarioPorId`, `obtenerPorCorreo`)
```js
async function obtenerTodos() {
  return db.usuario.findMany({ orderBy: { id: "desc" }, select: USUARIO_PUBLIC_SELECT });
}
```
Traducen a `SELECT ... FROM Usuario` vía Prisma. `obtenerPorCorreo(correo, includePassword)`
recibe un flag: si es `true` trae el hash (lo usa `authRoutes.js` para login/cambio de
contraseña); si es `false` solo sirve para chequear "¿ya existe este correo?" en el registro.

**Bloque 3 — Escrituras** (`crear`, `actualizar`, `eliminar`)
```js
async function crear(datos) {
  const password = await bcrypt.hash(datos.password, SALT_ROUNDS);
  return db.usuario.create({ data: { ...password, rol: datos.rol || "usuario", ... }, select: USUARIO_PUBLIC_SELECT });
}
```
`crear` **hashea la contraseña antes de guardarla** — el texto plano nunca toca la base de datos.
`actualizar` solo re-hashea si llega una `password` nueva (si no, la conserva). Ambas normalizan
`bancoId` a `Number(...)` o `null`.

**Bloque 4 — `cambiarPrimerLogin`**
```js
async function cambiarPrimerLogin(id, primerLogin) {
  return db.usuario.update({ where: { id }, data: { primerLogin }, select: USUARIO_PUBLIC_SELECT });
}
```
Apaga la bandera `primerLogin` tras un cambio de contraseña exitoso. La llama
`src/routes/authRoutes.js` al final de `POST /cambiar-password` (bloque 3 de esa sección), una vez
verificada la contraseña actual y guardada la nueva — así el flujo de "obligar a cambiar la
contraseña en el primer login" queda cerrado en la base de datos.

**Conexión:** todo este archivo lo usa `src/controllers/usuarioController.js` (CRUD normal) y
`src/routes/authRoutes.js` (login, registro, cambio de contraseña, saltándose el controller
porque necesita lógica extra de JWT/bcrypt).

### `transaccionModel.js`

**Bloque 1 — Constantes de selección**
```js
const USUARIO_SELECT = { id: true, nombre: true, correo: true };
const BANCO_SELECT = { id: true, nombreBanco: true };
```
Define qué datos del usuario/banco relacionado se incluyen dentro de cada transacción (nunca la
password, por ejemplo).

**Bloque 2 — Lecturas** (`obtenerTodas`, `obtenerPorUsuario`, `obtenerPorId`)
```js
async function obtenerPorUsuario(usuarioId) {
  return db.transaccion.findMany({ where: { usuarioId }, orderBy: { id: "desc" }, include: {...} });
}
```
`obtenerTodas` trae todo (para admins). `obtenerPorUsuario` filtra `WHERE usuarioId = ?` (para
usuarios normales, que solo deben ver lo suyo). Ambas usan `include` (no `select`) para traer la
transacción completa **más** el usuario y banco relacionados.

**Bloque 3 — Escrituras** (`crear`, `actualizar`, `eliminar`)
```js
async function crear(datos) {
  const data = {
    codigo: datos.codigo,
    tipo: datos.tipo,
    monto: datos.monto,
    impacto: datos.impacto,
    usuarioId: datos.usuarioId ? Number(datos.usuarioId) : null,
    bancoId: datos.bancoId ? Number(datos.bancoId) : null,
  };
  return db.transaccion.create({ data, include: {...} });
}
```
Normaliza los IDs foráneos a `Number` o `null` antes de escribir (el body HTTP llega como string).
`data` se arma campo por campo — antes se hacía `{ ...datos, usuarioId: ..., bancoId: ... }`,
lo que dejaba pasar hacia Prisma **cualquier** propiedad extra que trajera el body, incluyendo
`id` (que sí existe en el schema): un usuario autenticado podía crear su transacción eligiendo un
`id` arbitrario. Al listar los campos explícitamente, cualquier propiedad que no sea una de estas
seis simplemente se ignora, igual que ya hacía `usuarioModel.crear`/`actualizar` desde el
principio (ver [1.3](#13-srcmodels--capa-de-datos-habla-con-prisma)). `actualizar` sigue el mismo
principio pero solo agrega al `data` los campos que vinieron en el body (`!== undefined`), para
no pisar los que no llegaron en un `PUT` parcial ni aceptar campos fuera de esta lista.

**Conexión:** lo usa `src/controllers/transaccionController.js`, que decide *cuál* función de
lectura llamar según el rol del usuario autenticado.

### `bancoModel.js`

**Bloque único — CRUD directo**
```js
async function obtenerTodos() { return db.banco.findMany({ orderBy: { id: "desc" }, select: BANCO_SELECT }); }
async function crear(datos) { return db.banco.create({ data: { nombreBanco: datos.nombreBanco }, select: BANCO_SELECT }); }
```
El modelo más simple: 5 funciones (`obtenerTodos`, `obtenerBancoPorId`, `crear`, `actualizar`,
`eliminar`), cada una un CRUD de una sola tabla sin relaciones anidadas. Se conecta con
`src/controllers/bancoController.js`.

---

## 1.4 `src/controllers/` — capa de lógica de negocio

### `src/utils/prismaError.js` (helper compartido por los tres controllers y por `authRoutes.js`)

```js
function manejarErrorControlador(res, error, opciones = {}) {
  const { fallbackStatus = 400, fallbackMensaje = "No se pudo completar la operación" } = opciones;

  if (error.code === "P2002") {
    const campo = nombreCampoDesdeConstraint(error.meta?.target);
    return res.status(409).json({ error: `Ya existe un registro con ese ${CAMPOS_LEGIBLES[campo] || campo || "valor"}` });
  }
  if (error.code === "P2025") return res.status(404).json({ error: "El registro no existe" });
  if (error.code === "P2003") return res.status(400).json({ error: "Referencia inválida: el usuario o banco indicado no existe" });

  return res.status(fallbackStatus).json({ error: fallbackMensaje });
}
```
Antes, **todos** los `catch` de los controllers hacían `res.status(400).json({ error: error.message })`
— reenviaban el error de Prisma tal cual, incluyendo ruta del archivo, número de línea y
fragmento del código fuente (así se ve un error real de Prisma en la consola del navegador: expone
detalles internos que nunca deberían salir del servidor). Este helper traduce los códigos de error
más comunes de Prisma a mensajes claros y códigos HTTP correctos:

- **`P2002`** (constraint `@unique` violado, p. ej. `codigo` repetido en una transacción o `correo`
  repetido en un usuario) → `409 Conflict` con `"Ya existe un registro con ese código/correo"`.
  `nombreCampoDesdeConstraint` extrae el nombre del campo a partir del nombre de la constraint que
  genera Prisma (`Transaccion_codigo_key` → `codigo`), y `CAMPOS_LEGIBLES` lo traduce a español.
- **`P2025`** (el registro que se intenta actualizar/borrar ya no existe) → `404`.
- **`P2003`** (una foreign key como `usuarioId`/`bancoId` apunta a un id que no existe) → `400`
  con un mensaje explícito.
- Cualquier otro error (de Prisma o de cualquier otro tipo) cae al mensaje genérico que cada
  controller le pasa en `opciones.fallbackMensaje` — nunca se expone `error.message` original.

**Conexión:** lo importan `usuarioController.js`, `transaccionController.js`, `bancoController.js`
y `authRoutes.js`; cada uno lo llama dentro de su `catch` en vez de armar la respuesta de error a
mano.

### `usuarioController.js`

**Bloque 1 — `listarUsuarios` / `obtenerUsuario`**
```js
async function listarUsuarios(req, res) {
  try {
    const usuarios = await usuarioModel.obtenerTodos();
    res.status(200).json(usuarios);
  } catch (error) {
    manejarErrorControlador(res, error, { fallbackStatus: 500, fallbackMensaje: "No se pudo obtener la lista de usuarios" });
  }
}
```
Llaman al model y traducen el resultado a HTTP: `200` si hay datos, `404` si `obtenerUsuario` no
encuentra el id, `500` (vía `manejarErrorControlador`) si Prisma/MySQL falla por algo que no es un
error conocido (P2002/P2025/P2003).

**Bloque 2 — `crearUsuario` / `actualizarUsuario`**
```js
async function crearUsuario(req, res) {
  const datos = { ...req.body, bancoId: req.body.bancoId ? Number(req.body.bancoId) : null };
  if (!datos.nombre || !datos.correo || !datos.password) return res.status(400).json({...});
  const nuevo = await usuarioModel.crear(datos);
  res.status(201).json(nuevo);
}
```
Aquí vive la **validación de negocio**: campos obligatorios antes de tocar la base. Si la
validación falla responde `400` directo; si Prisma rechaza el dato (p. ej. `correo` duplicado), el
`catch` delega en `manejarErrorControlador`, que lo traduce a `409` con un mensaje legible.

**Bloque 3 — `eliminarUsuario`**
Solo delega a `usuarioModel.eliminar(id)` y responde `{ mensaje: "Usuario eliminado" }`.

**Conexión:** cada función es llamada desde `src/routes/usuarioRoutes.js`, una por endpoint. El
controller nunca importa Prisma directamente — solo `usuarioModel`.

### `transaccionController.js`

**Bloque 1 — `listarTransacciones` (control de visibilidad por rol)**
```js
async function listarTransacciones(req, res) {
  const esAdmin = req.user?.rol === "admin";
  const transacciones = esAdmin
    ? await transaccionModel.obtenerTodas()
    : await transaccionModel.obtenerPorUsuario(req.user?.id);
  res.status(200).json(transacciones);
}
```
La pieza clave de autorización de esta capa: `req.user` lo puso `authMiddleware` al decodificar el
JWT. Si es admin ve todo; si no, solo las transacciones donde `usuarioId` es la suya propia.

**Bloque 2 — `obtenerTransaccion` (chequeo de propiedad)**
```js
const esAdmin = req.user?.rol === "admin";
if (!esAdmin && transaccion.usuarioId !== req.user?.id) {
  return res.status(403).json({ error: "No tienes permiso para ver esta transacción" });
}
```
Aunque la transacción exista, si no es del usuario que la pide (y no es admin), responde `403`.

**Bloque 3 — `crearTransaccion` (fuerza el dueño real)**
```js
if (!req.user || req.user.rol !== "admin") {
  datos.usuarioId = req.user?.id ? Number(req.user.id) : null; // ignora lo que mande el body
} else {
  datos.usuarioId = datos.usuarioId ? Number(datos.usuarioId) : null; // admin sí puede asignar a otro
}
```
Un usuario normal **no puede** crear una transacción a nombre de otro: aunque el body traiga un
`usuarioId` distinto, se sobreescribe con el id del token. Solo el admin puede elegir el
`usuarioId`/`bancoId` libremente. También valida `monto >= 0`.

**Bloque 4 — `actualizarTransaccion` / `eliminarTransaccion` (solo admin)**
```js
if (!req.user || req.user.rol !== "admin") {
  return res.status(403).json({ error: "No tienes permiso para modificar transacciones" });
}
```
Editar y borrar transacciones es exclusivo de admins, aunque cualquiera pueda crear las suyas.

**Conexión:** todas dependen de `req.user`, que solo existe porque
`src/routes/transaccionRoutes.js` aplica `authMiddleware` antes del controller.

### `bancoController.js`

**Bloque único — CRUD con validación de `nombreBanco`**
```js
async function crearBanco(req, res) {
  const datos = { ...req.body };
  if (!datos.nombreBanco || !datos.nombreBanco.trim()) {
    return res.status(400).json({ error: "nombreBanco es obligatorio" });
  }
  const nuevo = await bancoModel.crear(datos);
  res.status(201).json(nuevo);
}
```
`crearBanco` y `actualizarBanco` rechazan con `400` un `nombreBanco` vacío o solo espacios antes
de tocar Prisma — igual que `usuarioController.crearUsuario` valida sus campos obligatorios. Si
pasa la validación y aun así Prisma lanza error (p. ej. `nombreBanco` duplicado, si en el futuro
se vuelve `@unique`), cae al `catch` y `manejarErrorControlador` arma la respuesta.

**Conexión:** el permiso de *quién* puede crear/editar/borrar un banco no vive aquí, sino en
`src/routes/bancoRoutes.js` (ver más abajo) — el controller es agnóstico al rol.

---

## 1.5 `src/middleware/` — capa transversal (se ejecuta antes del controller)

### `authMiddleware.js`

```js
function authMiddleware(req, res, next) {
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Token requerido" });
  try {
    req.user = jwt.verify(token, JWT_SECRET); // { id, correo, rol }
    next();
  } catch { return res.status(401).json({ error: "Token inválido" }); }
}
```
Lee el header `Authorization: Bearer <token>`, lo verifica con `jsonwebtoken` y, si es válido,
cuelga el payload decodificado (`id`, `correo`, `rol`) en `req.user` para que el controller lo
use. Si no hay token o es inválido/expiró, corta la petición con `401` y el controller nunca se
ejecuta. Se aplica en cada ruta de `usuarioRoutes.js`, `transaccionRoutes.js` y `bancoRoutes.js`.

### `adminMiddleware.js`

```js
function adminMiddleware(req, res, next) {
  if (req.user?.rol !== "admin") {
    return res.status(403).json({ error: "Requiere permisos de administrador" });
  }
  next();
}
```
Se ejecuta **siempre después** de `authMiddleware` (necesita que `req.user` ya exista). Si el rol
del token no es `"admin"`, corta con `403`. Se usa en las rutas de escritura de bancos y en
**todas** las rutas de usuarios, porque en el frontend esas pantallas solo son visibles para
admins (`FRONTEND/src/App.jsx`) — este middleware es lo que hace cumplir esa regla también del
lado del servidor, no solo escondiendo el botón en la interfaz.

---

## 1.6 `src/routes/` — capa de entrada HTTP

### `authRoutes.js` (el único grupo de rutas sin `authMiddleware`, porque es la puerta de entrada)

**Bloque 0 — Límite de intentos (`authLimiter`)**
```js
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Intenta de nuevo en unos minutos." },
});
router.use(authLimiter);
```
Antes de definir cualquier ruta, `router.use(authLimiter)` aplica el límite a **las tres** rutas
de este archivo (`/registro`, `/login`, `/cambiar-password`): máximo 10 peticiones cada 15 minutos
por IP, compartidas entre las tres. A partir de la número 11 responde `429` sin llegar siquiera a
tocar `usuarioModel`. Esto cierra la puerta a fuerza bruta de contraseñas — antes no había ningún
límite, y `/cambiar-password` en particular no exige token, así que sin este límite se podían
probar `passwordActual` sin fin para un `correo` conocido.

**Bloque 1 — `POST /registro`**
```js
const ADMIN_KEY = process.env.ADMIN_KEY || "ADMIN123";
const esAdmin = rol === "admin";
if (esAdmin && adminKey !== ADMIN_KEY) return res.status(403).json({...});
const nuevo = await usuarioModel.crear({ nombre, correo, password, rol: esAdmin ? "admin" : "usuario", primerLogin: true });
const token = jwt.sign({ id, correo, rol }, JWT_SECRET, { expiresIn: "8h" });
res.status(201).json({ token, usuario: nuevo });
```
Crea la cuenta y devuelve un JWT de una vez (no hace falta loguear después de registrarse).
`nuevo` viene de `usuarioModel.crear`, que usa `USUARIO_PUBLIC_SELECT` — nunca trae `password`, así
que esta respuesta ya es segura. Cualquiera que conozca `ADMIN_KEY` puede registrarse como admin;
esa clave ya no está escrita literal en el código, sale de `BACKEND/.env` (ver
[1.9 Variables de entorno](#19-variables-de-entorno-envenvexample)).

**Bloque 2 — `POST /login`**
```js
const usuario = await usuarioModel.obtenerPorCorreo(correo, true); // sí trae el hash
const passwordValido = await bcrypt.compare(password, usuario.password);
if (!passwordValido) return res.status(401).json({...});
const token = jwt.sign({...}, JWT_SECRET, { expiresIn: "8h" });
const { password: _password, ...usuarioSinPassword } = usuario; // se descarta el hash
res.status(200).json({ token, usuario: usuarioSinPassword });
```
Este endpoint es el único que **necesita** el hash (para compararlo con `bcrypt.compare`), por
eso pide `obtenerPorCorreo(correo, true)`. Antes de responder, el hash se separa con
*destructuring* (`_password`) y se descarta — el objeto que sí se envía (`usuarioSinPassword`)
nunca contiene la contraseña.

**Bloque 3 — `POST /cambiar-password`**
```js
const passwordValido = await bcrypt.compare(passwordActual, usuario.password);
await usuarioModel.actualizar(usuario.id, { ...usuario, password: passwordNueva });
const actualizado = await usuarioModel.cambiarPrimerLogin(usuario.id, false);
res.status(200).json({ mensaje: "Contraseña actualizada", usuario: actualizado });
```
Verifica la contraseña actual antes de permitir el cambio. Primero guarda el hash nuevo con
`usuarioModel.actualizar`, y después apaga la bandera `primerLogin` con
`usuarioModel.cambiarPrimerLogin(usuario.id, false)` — esta segunda llamada es la que cierra el
flujo de "cambiar la contraseña la primera vez" (antes existía la función pero nadie la invocaba).
El objeto `actualizado` que se responde viene de esa segunda llamada, que también usa
`USUARIO_PUBLIC_SELECT` — tampoco filtra el hash.

**Conexión:** el `token` generado aquí es el mismo que luego decodifica `authMiddleware` en todas
las demás rutas — es el punto donde nace la sesión que el frontend guarda en `localStorage`.

### `usuarioRoutes.js`

```js
router.get("/",     authMiddleware, adminMiddleware, controller.listarUsuarios);
router.get("/:id",  authMiddleware, adminMiddleware, controller.obtenerUsuario);
router.post("/",    authMiddleware, adminMiddleware, controller.crearUsuario);
router.put("/:id",  authMiddleware, adminMiddleware, controller.actualizarUsuario);
router.delete("/:id", authMiddleware, adminMiddleware, controller.eliminarUsuario);
```
Un único bloque: mapea cada verbo HTTP + URL a su función del controller, con la cadena completa
`authMiddleware → adminMiddleware → controller`. Todo este archivo es exclusivo de admins —
coincide con que en el frontend la pestaña "Usuarios" solo aparece para ese rol.

### `transaccionRoutes.js`

```js
router.get("/",     authMiddleware, controller.listarTransacciones);
router.get("/:id",  authMiddleware, controller.obtenerTransaccion);
router.post("/",    authMiddleware, controller.crearTransaccion);
router.put("/:id",  authMiddleware, controller.actualizarTransaccion);
router.delete("/:id", authMiddleware, controller.eliminarTransaccion);
```
Aquí **no** hay `adminMiddleware` a nivel de ruta — la distinción admin/usuario ocurre *dentro*
del controller (ver `transaccionController.js` bloques 1, 3 y 4), porque un usuario normal sí
puede crear/ver sus propias transacciones, solo que con reglas distintas a las de un admin.

### `bancoRoutes.js`

```js
router.get('/',     authMiddleware, controller.listarBancos);       // cualquier autenticado
router.get('/:id',  authMiddleware, controller.obtenerBanco);       // cualquier autenticado
router.post('/',    authMiddleware, adminMiddleware, controller.crearBanco);
router.put('/:id',  authMiddleware, adminMiddleware, controller.actualizarBanco);
router.delete('/:id', authMiddleware, adminMiddleware, controller.eliminarBanco);
```
Mezcla deliberada: las lecturas (`GET`) quedan abiertas a cualquier usuario autenticado porque
`FRONTEND/src/pages/Transacciones.jsx` (visible para todos los roles) necesita listar bancos para
el selector del formulario. Las escrituras sí requieren `adminMiddleware`, porque solo la pantalla
"Bancos" (admin-only en el frontend) las usa.

---

## 1.7 `src/server.js` — punto de arranque

```js
require("dotenv").config();
const app = express();
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/transacciones", transaccionRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/bancos", bancoRoutes);
app.listen(PORT, () => console.log(`Servidor escuchando en http://localhost:${PORT}`));
```
**Bloque único.** Carga `.env`, crea la app Express, activa `express.json()` (para poder leer
`req.body` como JSON) y monta cada grupo de rutas bajo su prefijo (`/api/auth`,
`/api/transacciones`, `/api/usuarios`, `/api/bancos`) antes de abrir el puerto (`5000` por
defecto). Es el único archivo que conoce la existencia de *todos* los routers a la vez.

`cors({ origin: FRONTEND_URL })` restringe qué origen puede leer las respuestas de esta API desde
el navegador — antes era `cors()` sin argumentos, que refleja *cualquier* origen. Con un `origin`
fijo, el navegador solo deja que el JS de `FRONTEND_URL` (por defecto `http://localhost:5173`, la
URL que sirve Vite) lea la respuesta; un sitio en otro dominio puede seguir *enviando* la
petición, pero el navegador le bloquea la lectura porque el `Access-Control-Allow-Origin` que
devuelve el servidor no coincide con su propio origen. `FRONTEND_URL` sale de `BACKEND/.env`, así
que en producción basta con apuntarla al dominio real donde se despliegue el frontend.

---

## 1.8 `src/scripts/seedAdmin.js`

```js
async function main() {
  const existente = await db.usuario.findUnique({ where: { correo: "admin@sistema.com" } });
  if (existente) return console.log("El usuario administrador ya existe");
  const password = await bcrypt.hash("Admin123!", 10);
  await db.usuario.create({ data: { nombre: "Administrador", correo, password, rol: "admin", primerLogin: true } });
}
```
Script independiente (se corre con `node src/scripts/seedAdmin.js`, no forma parte del servidor
en ejecución): crea un usuario admin inicial si no existe uno con ese correo, para no depender del
flujo de `/registro` + `adminKey` la primera vez que se levanta el proyecto. Usa `db` (el mismo
singleton de `src/db.js`) y `bcrypt` directamente, igual que `usuarioModel.crear`.

---

## 1.9 Variables de entorno (`.env`/`.env.example`)

```
DATABASE_URL="mysql://root:12345@localhost:3306/empresa_db"
JWT_SECRET="<cadena aleatoria larga>"
ADMIN_KEY="<clave para registrarse como admin>"
FRONTEND_URL="http://localhost:5173"
```
`BACKEND/.env` (ignorado por git) ahora define **cuatro** variables, no solo `DATABASE_URL`:

- `JWT_SECRET` — la lee `src/middleware/authMiddleware.js` (para verificar el token) y
  `src/routes/authRoutes.js` (para firmarlo). Antes no existía en `.env` y el servidor corría
  siempre con el valor por defecto hardcodeado en el código; ahora ese valor por defecto solo
  actúa como red de seguridad si alguien borra la variable, pero en un checkout normal siempre
  viene del `.env`.
- `ADMIN_KEY` — la lee `authRoutes.js` en `POST /registro` para decidir si se acepta `rol: "admin"`.
  Reemplaza el literal `"ADMIN123"` que antes estaba escrito directo en el código.
- `FRONTEND_URL` — la lee `src/server.js` para configurar `cors({ origin: FRONTEND_URL })`, el
  único origen desde el que el navegador puede leer las respuestas de la API.

`BACKEND/.env.example` (sí trackeado en git) documenta esas cuatro claves con valores de ejemplo,
para que cualquiera que clone el repo sepa qué copiar a su propio `.env`.

---

# 2. FRONTEND

Aplicación React (Vite + Tailwind). No tiene capas tan marcadas como el backend, pero sigue un
patrón consistente: **`api/*.js`** (habla con el backend) → **`pages/*.jsx`** (estado + UI) →
**`App.jsx`** (sesión, rol, navegación) → **`main.jsx`** (arranque).

```
main.jsx  →  App.jsx  →  pages/*.jsx  →  api/*.js  →  fetch()  →  BACKEND
```

## 2.1 `src/api/` — capa de acceso a la API (equivalente al `models/` del backend, pero del lado del cliente)

### `http.js` (módulo compartido)

```js
export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const STORAGE_KEY = "sistema-crud-auth";

export function obtenerAuthHeaders() {
  const sesion = localStorage.getItem(STORAGE_KEY);
  if (!sesion) return { "Content-Type": "application/json" };
  const parsed = JSON.parse(sesion);
  return { "Content-Type": "application/json", Authorization: `Bearer ${parsed.token}` };
}
```
Antes esta función y la URL base estaban repetidas de forma idéntica en `usuarios.js`,
`transacciones.js` y `bancos.js`. Ahora viven una sola vez aquí:

- `BASE_URL` sale de `import.meta.env.VITE_API_URL` (variable de Vite, definida en
  `FRONTEND/.env`), con el mismo valor de siempre (`http://localhost:5000`) como *fallback* si la
  variable no está seteada.
- `STORAGE_KEY` es el nombre de la clave de `localStorage` (`"sistema-crud-auth"`), también antes
  repetido en cada archivo que necesitaba leer o revisar la sesión.
- `obtenerAuthHeaders()` lee el token guardado en `localStorage` (lo puso `App.jsx` al hacer
  login) y arma el header `Authorization: Bearer <token>` — es lo que `authMiddleware.js` del
  backend espera en cada petición protegida.

**Conexión:** lo importan `usuarios.js`, `transacciones.js`, `bancos.js` (para `BASE_URL` y
`obtenerAuthHeaders`), `App.jsx` (para `BASE_URL` y `STORAGE_KEY`) y `pages/Transacciones.jsx`
(para `STORAGE_KEY`, al leer la sesión directo de `localStorage`).

### `usuarios.js`, `transacciones.js`, `bancos.js`

Los tres archivos repiten el mismo patrón, ahora apoyado en `http.js`:

**Bloque 1 — URL del recurso**
```js
import { BASE_URL, obtenerAuthHeaders } from "./http";
const RESOURCE_URL = `${BASE_URL}/api/usuarios`;
```
Compone la URL completa del recurso a partir del `BASE_URL` compartido.

**Bloque 2 — Cuatro funciones CRUD por recurso**
```js
export async function obtenerUsuarios() {
  const respuesta = await fetch(`${RESOURCE_URL}/`, { headers: obtenerAuthHeaders() });
  return respuesta.json();
}
export async function crearUsuario(datos) {
  const respuesta = await fetch(`${RESOURCE_URL}/`, { method: "POST", headers: obtenerAuthHeaders(), body: JSON.stringify(datos) });
  return respuesta.json();
}
```
`obtenerX` / `crearX` / `actualizarX` / `eliminarX`, uno por cada endpoint REST del backend
(`GET`, `POST`, `PUT`, `DELETE` contra `RESOURCE_URL`). Cada función es un `fetch` fino sin lógica
extra: no valida nada, solo reenvía y devuelve `respuesta.json()` tal cual (incluyendo el
`{ error: "..." }` si el backend respondió con error, que las páginas revisan después).

**Conexión:**
- `usuarios.js` (`RESOURCE_URL = .../api/usuarios`) es usado por `pages/Usuarios.jsx` y por
  `pages/Transacciones.jsx` (para el selector "Usuario responsable").
- `transacciones.js` (`RESOURCE_URL = .../api/transacciones`) es usado solo por
  `pages/Transacciones.jsx`.
- `bancos.js` (`RESOURCE_URL = .../api/bancos`) es usado por `pages/Bancos.jsx` y también por
  `pages/Usuarios.jsx` y `pages/Transacciones.jsx` (para sus respectivos selectores de banco).

---

## 2.2 `src/pages/` — una página por recurso (estado + formulario + tabla)

Las tres páginas comparten la misma forma: `useState` para la lista y el formulario,
`useEffect` para cargar datos al montar, un `<form>` que sirve tanto para crear como para editar
(según haya o no `editandoId`), y una `<table>` que lista y ofrece "Editar"/"Eliminar" por fila.

### `Usuarios.jsx`

**Bloque 1 — Estado y carga inicial**
```js
const [usuarios, setUsuarios] = useState([]);
const [bancos, setBancos] = useState([]);
useEffect(() => { cargarUsuarios(); cargarBancos(); }, []);
```
Al montar la página pide la lista de usuarios (`api/usuarios.js`) y de bancos (`api/bancos.js`,
para el `<select>` de "Banco asociado" del formulario).

**Bloque 2 — `editar` / `cancelarEdicion`**
```js
function editar(usuario) {
  setEditandoId(usuario.id);
  setFormulario({
    nombre: usuario.nombre,
    correo: usuario.correo,
    password: "",
    bancoId: usuario.banco?.id ?? "",
    esAdmin: usuario.rol === "admin",
  });
}
```
Precarga el formulario con los datos del usuario clickeado; la `password` siempre arranca vacía
(el placeholder del input dice "déjalo vacío para no cambiarla" — el backend, en
`usuarioModel.actualizar`, respeta eso: solo re-hashea si llega password no vacía). El checkbox
**"Es administrador"** se precarga comparando `usuario.rol === "admin"`.

**Bloque 3 — `enviarFormulario` (crear o actualizar según el modo, incluye el rol)**
```js
const datos = {
  nombre: formulario.nombre,
  correo: formulario.correo,
  bancoId: formulario.bancoId || null,
  rol: formulario.esAdmin ? "admin" : "usuario",
};
const respuesta = editandoId ? await actualizarUsuario(editandoId, datos) : await crearUsuario(datos);
if (respuesta.error) { setError(respuesta.error); return; }
cancelarEdicion();
await cargarUsuarios();
```
El checkbox **"Es administrador"** del formulario se traduce a `rol: "admin"` o `rol: "usuario"`
antes de enviarse. Esta es la única pantalla del frontend donde un admin puede asignar o quitar el
rol de administrador a otro usuario — el backend ya soportaba `rol` en `usuarioModel.crear`/
`actualizar` desde el principio (`usuarioController.js` lo reenvía tal cual vía `...req.body`), el
formulario solo no lo exponía. Como `usuarioRoutes.js` exige `adminMiddleware` en `POST`/`PUT`,
solo un admin ya autenticado puede usar este campo. Un mismo formulario sirve para las dos
operaciones: si hay `editandoId` llama a `PUT`, si no a `POST`. Si el backend devolvió `{ error }`
(por ejemplo, correo duplicado desde
`usuarioController.js`), lo muestra en pantalla sin recargar la lista; si salió bien, limpia el
formulario y refresca la tabla.

**Conexión:** esta página solo es visible si `rol === "admin"` (ver `App.jsx`), lo cual coincide
con que `usuarioRoutes.js` en el backend exige `adminMiddleware` en todos sus endpoints.

### `Transacciones.jsx`

**Bloque 1 — Sesión y rol**
```js
import { STORAGE_KEY } from "../api/http";
const sesion = useMemo(() => JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"), []);
const esAdmin = sesion?.usuario?.rol === "admin";
```
`STORAGE_KEY` viene del módulo compartido `api/http.js` (antes esta página tenía su propia
constante `const STORAGE_KEY = "sistema-crud-auth"` duplicada). Lee la sesión directo de
`localStorage` (no la recibe como prop) para saber el rol y decidir qué
mostrar: el `<select>` de "Usuario responsable" solo aparece si `esAdmin` (bloque JSX
`{esAdmin && (...)}`), y la columna "Acciones" muestra Editar/Eliminar solo para admin —
para un usuario normal dice "Solo lectura".

**Bloque 2 — Carga inicial (tres fuentes)**
```js
useEffect(() => { cargarTransacciones(); cargarUsuarios(); cargarBancos(); }, []);
```
Trae transacciones (ya filtradas por el backend según el rol — ver
`transaccionController.listarTransacciones`), usuarios (para el selector, solo lo usa si es
admin) y bancos (para el selector, lo ve cualquier rol).

**Bloque 3 — `enviarFormulario` (blindaje del lado del cliente)**
```js
const datos = { codigo, tipo, monto: Number(...), impacto: Number(...), usuarioId: ..., bancoId: ... };
if (!esAdmin) { delete datos.usuarioId; }
```
Si no es admin, ni siquiera envía `usuarioId` en el body — aunque esto es solo una comodidad de
interfaz, porque el backend (`transaccionController.crearTransaccion`) igual **ignora y
sobreescribe** ese campo con el id del token si el usuario no es admin, así que la seguridad real
no depende de esta línea.

**Conexión:** es la única página visible para ambos roles (`roles: ["admin", "usuario"]` en
`App.jsx`), y la única que usa los tres archivos de `api/` a la vez.

### `Bancos.jsx`

**Bloque único — CRUD simple de un solo campo**
```js
const datos = { nombreBanco: formulario.nombreBanco };
const respuesta = editandoId ? await actualizarBanco(editandoId, datos) : await crearBanco(datos);
```
La página más simple: un formulario con un solo input (`nombreBanco`) y una tabla de dos columnas.
Mismo patrón crear/editar que las otras dos páginas. Visible solo para admin, igual que
`Usuarios.jsx`.

---

## 2.3 `src/App.jsx` — sesión, rol y navegación

**Bloque 1 — Tabla de páginas por rol**
```js
const PAGINAS = {
  transacciones: { etiqueta: "Transacciones", Componente: Transacciones, roles: ["admin", "usuario"] },
  usuarios:      { etiqueta: "Usuarios",      Componente: Usuarios,      roles: ["admin"] },
  bancos:        { etiqueta: "Bancos",        Componente: Bancos,        roles: ["admin"] },
};
```
Único punto de la app donde se decide qué pestañas puede ver cada rol. Es el equivalente en el
frontend a lo que `adminMiddleware.js` hace en el backend — pero esto solo oculta botones, **no
sustituye** la protección real del servidor (por eso las rutas de usuarios/bancos también están
protegidas del lado del backend).

**Bloque 2 — Login/registro (`manejarSubmit`)**
```js
import { BASE_URL, STORAGE_KEY } from "./api/http";
const endpoint = modo === "login" ? "/api/auth/login" : "/api/auth/registro";
const respuesta = await fetch(`${BASE_URL}${endpoint}`, { method: "POST", body: JSON.stringify(payload) });
const datos = await respuesta.json();
localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: datos.token, usuario: datos.usuario }));
setSesion(nuevaSesion);
```
El único lugar de todo el frontend que llama directo a `fetch` en vez de pasar por
`src/api/{usuarios,transacciones,bancos}.js` (porque antes de haber sesión no hay token que
mandar), pero reutiliza `BASE_URL` y `STORAGE_KEY` del módulo compartido `api/http.js` en vez de
tener su propia constante `http://localhost:5000` y su propia `STORAGE_KEY` (así quedaba antes).
Guarda `{ token, usuario }` en `localStorage` bajo esa misma key — la que leen
`obtenerAuthHeaders()` en los tres archivos de `api/`.

**Bloque 3 — Auto-logout por inactividad**
```js
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
useEffect(() => {
  const resetTimer = () => { clearTimeout(timer); timer = setTimeout(() => { localStorage.removeItem(STORAGE_KEY); setSesion(null); }, INACTIVITY_TIMEOUT_MS); };
  ["mousemove", "keydown", "click", "scroll", "touchstart"].forEach(e => window.addEventListener(e, resetTimer));
}, [sesion]);
```
Si pasan 10 minutos sin ningún evento de interacción, borra la sesión de `localStorage` y vuelve a
la pantalla de login — puramente del lado del cliente (el JWT en sí expira a las 8h,
`expiresIn: "8h"` en `authRoutes.js`, independientemente de esto).

**Bloque 4 — Render condicional**
```js
if (!sesion) return (/* formulario de login/registro */);
const paginasPermitidas = Object.entries(PAGINAS).filter(([, c]) => c.roles.includes(rol));
const Componente = PAGINAS[paginaActual]?.Componente || Transacciones;
return (/* barra de navegación + <Componente /> */);
```
Sin sesión, muestra el formulario de acceso. Con sesión, filtra `PAGINAS` según el rol, arma la
barra de navegación solo con las pestañas permitidas, y renderiza el componente de la pestaña
activa (con fallback a `Transacciones`, que es la única página que todos los roles pueden ver).

**Conexión:** es el componente raíz "real" (importa y decide entre `Transacciones`, `Usuarios`,
`Bancos`); `main.jsx` solo lo monta.

---

## 2.4 `src/main.jsx` — arranque de React

```js
createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
);
```
**Bloque único.** Toma el `<div id="root">` de `index.html`, monta ahí el árbol de React
empezando por `<App />`, envuelto en `StrictMode` (activa checks adicionales de React en
desarrollo, no afecta producción). Es el equivalente en el frontend a lo que `server.js` es en el
backend: el punto de entrada que arranca todo lo demás.

---

## 2.5 `vite.config.js`

```js
export default defineConfig({ plugins: [react(), tailwindcss()] });
```
Configura el bundler Vite con dos plugins: soporte de JSX/Fast-Refresh de React, y compilación de
Tailwind CSS v4 directamente vía plugin (sin `postcss.config.js` aparte). Vite expone
automáticamente a `import.meta.env` cualquier variable que empiece con `VITE_` definida en
`FRONTEND/.env` — así es como `src/api/http.js` obtiene `VITE_API_URL` sin necesidad de tocar
este archivo de configuración.

### `.env` / `.env.example`
```
VITE_API_URL=http://localhost:5000
```
`FRONTEND/.env` (ignorado por git, agregado a `.gitignore`) define la URL base del backend. Antes
estaba hardcodeada de forma idéntica en cuatro archivos (`api/usuarios.js`, `api/transacciones.js`,
`api/bancos.js` y `App.jsx`); ahora todos la leen de `api/http.js`, que a su vez la toma de esta
variable de entorno. `FRONTEND/.env.example` (sí trackeado) documenta el mismo valor para que
cualquiera que clone el repo sepa qué copiar a su propio `.env`.

---

# 3. Resumen del flujo completo (ejemplo real: crear una transacción)

1. El usuario llena el formulario en **`FRONTEND/src/pages/Transacciones.jsx`** y da submit.
2. `enviarFormulario` arma el objeto `datos` y llama a `crearTransaccion(datos)` de
   **`FRONTEND/src/api/transacciones.js`**.
3. Esa función hace `fetch(POST /api/transacciones/)` con el header `Authorization: Bearer <token>`
   (armado por `obtenerAuthHeaders()`, leyendo el token que **`App.jsx`** guardó en
   `localStorage` al hacer login).
4. En el backend, **`BACKEND/src/server.js`** ya montó `transaccionRoutes` bajo `/api/transacciones`.
5. **`BACKEND/src/routes/transaccionRoutes.js`** pasa la petición por `authMiddleware` (verifica el
   JWT y arma `req.user`), y de ahí a `transaccionController.crearTransaccion`.
6. **`BACKEND/src/controllers/transaccionController.js`** valida `monto >= 0`, decide el
   `usuarioId` real según el rol de `req.user`, y llama a `transaccionModel.crear(datos)`.
7. **`BACKEND/src/models/transaccionModel.js`** normaliza los IDs y ejecuta
   `db.transaccion.create(...)` usando el `PrismaClient` de **`BACKEND/src/db.js`**.
8. Prisma traduce eso a SQL contra MySQL, usando la estructura definida en
   **`BACKEND/prisma/schema.prisma`**, y devuelve la fila creada con su `usuario`/`banco`
   incluidos.
9. La respuesta JSON sube de vuelta por las mismas capas hasta el `fetch` original, y
   `Transacciones.jsx` refresca la tabla llamando de nuevo a `cargarTransacciones()`.

---

# 4. Mejoras aplicadas

Las mejoras detectadas en revisiones anteriores ya están implementadas en el código (no quedan
pendientes):

| # | Mejora | Dónde se aplicó |
|---|---|---|
| 1 | `JWT_SECRET` movido a variable de entorno | `BACKEND/.env`, `BACKEND/.env.example` — ver [1.9](#19-variables-de-entorno-envenvexample) |
| 2 | `ADMIN_KEY` movido a variable de entorno (ya no es el literal `"ADMIN123"`) | `BACKEND/src/routes/authRoutes.js`, `BACKEND/.env`, `BACKEND/.env.example` |
| 3 | `usuarioModel.cambiarPrimerLogin` conectada al flujo real | `BACKEND/src/routes/authRoutes.js` → `POST /cambiar-password` |
| 4 | Validación de `nombreBanco` no vacío | `BACKEND/src/controllers/bancoController.js` → `crearBanco`, `actualizarBanco` |
| 5 | `obtenerAuthHeaders()` centralizada (ya no duplicada) | nuevo `FRONTEND/src/api/http.js`, importado desde `usuarios.js`, `transacciones.js`, `bancos.js`, `App.jsx` y `pages/Transacciones.jsx` |
| 6 | URL base del backend movida a variable de entorno de Vite | `FRONTEND/.env`, `FRONTEND/.env.example`, `FRONTEND/src/api/http.js` (`import.meta.env.VITE_API_URL`) |
| 7 | Checkbox **"Es administrador"** en el panel de gestión de usuarios | `FRONTEND/src/pages/Usuarios.jsx` — el formulario ahora envía `rol: "admin"`/`"usuario"`; el backend ya lo soportaba, solo faltaba exponerlo en esta pantalla (distinta del checkbox de registro público en `App.jsx`, que ya existía) |
| 8 | Mass assignment: `id` ya no se puede inyectar al crear/actualizar una transacción | `BACKEND/src/models/transaccionModel.js` — `crear`/`actualizar` arman `data` campo por campo en vez de hacer `{ ...datos, ... }` |
| 9 | Límite de intentos (`rate limiting`) en `/api/auth/*` | nueva dependencia `express-rate-limit`, aplicada en `BACKEND/src/routes/authRoutes.js` (10 peticiones / 15 min por IP, compartido entre `/registro`, `/login`, `/cambiar-password`) |
| 10 | CORS restringido a la URL real del frontend (antes aceptaba cualquier origen) | `BACKEND/src/server.js` (`cors({ origin: FRONTEND_URL })`), variable `FRONTEND_URL` en `BACKEND/.env`/`.env.example` |
| 11 | Mensajes de error de Prisma ya no se reenvían crudos al cliente | nuevo `BACKEND/src/utils/prismaError.js` (`manejarErrorControlador`), usado en los `catch` de `usuarioController.js`, `transaccionController.js`, `bancoController.js` y `authRoutes.js` — traduce `P2002`/`P2025`/`P2003` a mensajes legibles (ver [1.4](#14-srccontrollers--capa-de-lógica-de-negocio)) |

**Nota para quien clone el repo:** `BACKEND/.env` y `FRONTEND/.env` no viajan en git (están en
`.gitignore`). Cada uno trae su `.env.example` correspondiente — hay que copiarlo a `.env` y
completar los valores (`JWT_SECRET` con una cadena aleatoria propia, `ADMIN_KEY` con la clave que
se quiera usar, `FRONTEND_URL` con el dominio real del frontend en producción) antes de levantar
el proyecto por primera vez.

## Vulnerabilidades detectadas que quedan pendientes (no aplicadas, solo documentadas)

De la revisión de seguridad más reciente, estas quedaron fuera de las corregidas arriba:

- No hay política de longitud mínima de contraseña, ni en frontend ni en backend.
- `seedAdmin.js` crea siempre las mismas credenciales por defecto (`admin@sistema.com` /
  `Admin123!`) — hay que rotarlas si el script se corre en un entorno real.
- `jwt.verify(token, JWT_SECRET)` en `authMiddleware.js` no fija `{ algorithms: ["HS256"] }`; hoy
  no es explotable (no hay claves asimétricas en juego), pero es buena práctica pinearlo.
- No hay cabeceras de seguridad adicionales (tipo `helmet`).
