# Proyecto Completo — CRUD de Transacciones (Backend + Frontend + Base de Datos)

Mini proyecto de práctica: un **CRUD real de tres capas que se comunican por red**, tal como
funciona una aplicación web de verdad.

```
┌─────────────────┐        HTTP / JSON        ┌───────────────────────┐        Prisma        ┌──────────────────┐
│   FRONTEND       │  ───────────────────────► │   BACKEND              │ ───────────────────► │  BASE DE DATOS     │
│ React + Vite     │  ◄─────────────────────── │ Express (routes →      │ ◄─────────────────── │  MySQL (Docker)    │
│ + Tailwind CSS   │       fetch()             │ controllers → models)  │                       │  contenedor        │
│ puerto 5173      │                            │ puerto 5000            │                       │  "empresa"         │
└─────────────────┘                            └───────────────────────┘                       └──────────────────┘
```

**Punto clave: son tres procesos completamente independientes.** No es un monolito: cada uno se
enciende, se apaga y se revisa por separado, en su propia terminal.

- **`BACKEND/`** — servidor Express (Node.js) con arquitectura en capas (`routes` → `controllers` →
  `models`) que expone `Transaccion` y `Usuario` como una API REST. Ver
  [`BACKEND/README.md`](BACKEND/README.md).
- **`FRONTEND/`** — aplicación React (Vite + Tailwind) que consume esa API y permite hacer el
  CRUD completo desde el navegador. Ver [`FRONTEND/README.md`](FRONTEND/README.md).
- **Base de datos** — un contenedor Docker con MySQL, creado una sola vez y reutilizado en cada
  sesión de trabajo (ver más abajo cómo crearlo).

---

## Prerrequisitos (instalar una sola vez)

| Herramienta | Para qué | Descarga | Verificar instalación |
|---|---|---|---|
| **Node.js (LTS)** | Correr el backend (Express) y el frontend (React + Vite) | <https://nodejs.org/> | `node -v` y `npm -v` |
| **Docker Desktop** | Correr la base de datos MySQL | <https://www.docker.com/products/docker-desktop/> | `docker -v` |

---

## Primera vez: crear la base de datos con Docker

Este comando crea un contenedor MySQL llamado `empresa`, con la base `empresa_db` ya creada
dentro, usuario `root` y password `12345` (los mismos valores que espera `BACKEND/.env`):

```powershell
docker run --name empresa -e MYSQL_ROOT_PASSWORD=12345 -e MYSQL_DATABASE=empresa_db -p 3306:3306 -d mysql:8
```

- `--name empresa` — nombre del contenedor, para poder apagarlo/encenderlo después.
- `-e MYSQL_ROOT_PASSWORD=12345` — contraseña del usuario `root`.
- `-e MYSQL_DATABASE=empresa_db` — crea automáticamente la base `empresa_db` al iniciar.
- `-p 3306:3306` — expone el puerto de MySQL en tu máquina.
- `-d mysql:8` — corre en segundo plano (`-d`), usando la imagen oficial `mysql:8`.

Espera unos 20-30 segundos la primera vez (MySQL tarda en inicializar el volumen de datos).
Solo tienes que correr este comando **una vez por máquina**. Las siguientes veces, el contenedor
ya existe y solo hace falta encenderlo con `docker start empresa` (ver abajo).

Las tablas (`Transaccion`, `Usuario`) todavía no existen dentro de esa base — las crea Prisma en
el paso "Backend" de abajo con `npx prisma db push`.

---

## Cómo encender todo (en este orden, cada uno en su propia terminal)

### 1. Base de datos

```powershell
docker start empresa
```

Espera unos 10-20 segundos a que MySQL esté listo.

### 2. Backend (terminal aparte)

```powershell
cd "SISTEMA_CRUD\BACKEND"
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Déjalo corriendo. Verifica en el navegador o con `curl`: <http://localhost:5000/api/transacciones/>

### 3. Frontend (otra terminal aparte)

```powershell
cd "SISTEMA_CRUD\FRONTEND"
npm install
npm run dev
```

Abre <http://localhost:5173> — ahí verás las pestañas de Transacciones y Usuarios con sus
formularios para crear, editar y eliminar.

---

## ¿Por qué separarlo así y no todo junto?

Es la forma en que se construyen las aplicaciones web reales: el equipo de backend puede cambiar
de Express a otro framework sin tocar una sola línea de React, y el equipo de frontend puede
cambiar todo el diseño sin tocar una sola línea del backend. Lo único que los conecta es el **contrato**: la
lista de endpoints REST documentada en [`BACKEND/README.md`](BACKEND/README.md). Si mañana se
reemplaza el frontend por una app de celular, el backend no se entera ni cambia.

---

## Resumen ultra-rápido (copiar y pegar)

```powershell
# Solo la primera vez, para crear el contenedor
docker run --name empresa -e MYSQL_ROOT_PASSWORD=12345 -e MYSQL_DATABASE=empresa_db -p 3306:3306 -d mysql:8

# Terminal 1
docker start empresa

# Terminal 2
cd "SISTEMA_CRUD\BACKEND"
npm install
npx prisma generate
npx prisma db push
npm run dev

# Terminal 3
cd "SISTEMA_CRUD\FRONTEND"
npm install
npm run dev
```

Luego abre <http://localhost:5173> en el navegador. 🎉

---

## Problemas comunes con la base de datos

- **`docker: Error response from daemon: Conflict. The container name "/empresa" is already in
  use`:** el contenedor ya existe, no necesitas volver a crearlo. Solo corre `docker start empresa`.
- **`Can't reach database server at localhost:3306`:** el contenedor no está corriendo. Corre
  `docker start empresa` y espera ~15 segundos.
- **Quieres empezar de cero (borrar todos los datos):**
  ```powershell
  docker rm -f empresa
  ```
  y luego vuelve a correr el `docker run` de la sección "Primera vez".
