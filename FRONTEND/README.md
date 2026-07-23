# FRONTEND — React + Vite + Tailwind CSS

Esta es una aplicación **independiente**. No sabe qué tecnología usa el backend (Express, Prisma,
MySQL): solo sabe hacer peticiones HTTP a `http://localhost:5000` y dibujar lo que reciba. Se
enciende sola, con sus propios comandos, en un puerto distinto al del backend.

---

## ¿Por qué Node.js?

React, Vite y Tailwind son herramientas que corren sobre **Node.js** (un motor para ejecutar
JavaScript fuera del navegador). `npm` (Node Package Manager) es el instalador de paquetes que
viene incluido con Node — es el "pip" del mundo JavaScript.

### Instalar Node.js

1. Entra a <https://nodejs.org/> y descarga la versión **LTS** (la recomendada, más estable).
2. Instala con las opciones por defecto (siguiente, siguiente, siguiente).
3. Verifica que quedó instalado abriendo una terminal nueva:

   ```powershell
   node -v
   npm -v
   ```

   Deberías ver un número de versión en cada comando (por ejemplo `v22.x.x` y `10.x.x`).

---

## Estructura de carpetas (lo más simple posible)

```
FRONTEND/
├── index.html            # La única página HTML; React "monta" la app adentro
├── package.json           # Lista de dependencias y comandos
├── vite.config.js          # Configuración de Vite (incluye el plugin de Tailwind)
└── src/
    ├── main.jsx            # Punto de entrada: monta <App /> dentro del HTML
    ├── App.jsx             # Componente raíz: layout compartido + tabs (Transacciones / Usuarios)
    ├── index.css           # Un solo import: @import "tailwindcss";
    ├── api/
    │   ├── transacciones.js  # Todas las llamadas fetch() de Transaccion, en un solo lugar
    │   └── usuarios.js        # Todas las llamadas fetch() de Usuario, en un solo lugar
    └── pages/
        ├── Transacciones.jsx  # Tabla + formulario del CRUD de transacciones
        └── Usuarios.jsx        # Tabla + formulario del CRUD de usuarios
```

**El paralelismo con el backend**:

| Backend (Express) | Frontend (React) | Rol |
|---|---|---|
| `routes/` | `api/` | El punto de contacto con "el otro lado" (URLs / fetch) |
| `controllers/` | `pages/` | Qué hacer con los datos y qué mostrar |
| `models/` (habla con Prisma) | — | No aplica: el frontend nunca toca la base de datos directamente |

Cada tabla (`Transaccion`, `Usuario`) tiene su propia página en `pages/` y su propio archivo en
`api/`. `App.jsx` decide cuál mostrar con un par de pestañas simples (sin librería de routing).

---

## Instalación y ejecución

Parado **dentro de la carpeta `FRONTEND`**:

```powershell
cd "SISTEMA_CRUD\FRONTEND"
npm install
npm run dev
```

`npm install` lee `package.json` y descarga las dependencias (React, Vite, Tailwind) a la carpeta
`node_modules/` (no se sube a git — por eso pesa "cero" en el repositorio). `npm run dev` levanta
el servidor de desarrollo, normalmente en <http://localhost:5173>.

> ⚠️ Para que la pantalla realmente muestre datos, el **backend** debe estar corriendo en el
> puerto 5000 (ver [`../BACKEND/README.md`](../BACKEND/README.md)) y el contenedor Docker
> `empresa` encendido. El frontend no arranca la base de datos ni el backend por su cuenta.

---

## Resumen rápido (copiar y pegar)

```powershell
cd "SISTEMA_CRUD\FRONTEND"
npm install
npm run dev
```

Abre <http://localhost:5173> en el navegador.

---

## ¿Qué hace `pages/Transacciones.jsx`?

1. Al cargar la página, pide la lista de transacciones (`obtenerTransacciones()`) y la lista de
   usuarios (`obtenerUsuarios()`, para llenar el selector "Usuario responsable") y las pinta.
2. El formulario de arriba crea una transacción nueva (`crearTransaccion`) o, si se presionó
   "Editar" en una fila, actualiza esa transacción (`actualizarTransaccion`).
3. El botón "Eliminar" de cada fila llama a `eliminarTransaccion(id)`.
4. Si el backend responde con un error (por ejemplo, `monto` negativo), se muestra en rojo debajo
   del formulario.

## ¿Qué hace `pages/Usuarios.jsx`?

Mismo patrón que `Transacciones.jsx`: carga la lista con `obtenerUsuarios()`, crea/edita con
`crearUsuario`/`actualizarUsuario` y borra con `eliminarUsuario`. Al editar, el campo `password`
se deja vacío a propósito — si no lo llenas, el backend conserva la contraseña anterior en vez de
sobrescribirla con una cadena vacía.

Cada página vive en su propio archivo a propósito, para que se pueda seguir el flujo de datos de
principio a fin sin saltar entre muchos componentes.
