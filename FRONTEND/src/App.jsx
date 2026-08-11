import { useEffect, useMemo, useState } from "react";
import Bancos from "./pages/Bancos";
import Transacciones from "./pages/Transacciones";
import Usuarios from "./pages/Usuarios";
import { BASE_URL, STORAGE_KEY } from "./api/http";

const PAGINAS = {
  transacciones: { etiqueta: "Transacciones", Componente: Transacciones, roles: ["admin", "usuario"] },
  usuarios: { etiqueta: "Usuarios", Componente: Usuarios, roles: ["admin"] },
  bancos: { etiqueta: "Bancos", Componente: Bancos, roles: ["admin"] },
};

const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

function App() {
  const [pagina, setPagina] = useState("transacciones");
  const [sesion, setSesion] = useState(() => {
    const guardada = localStorage.getItem(STORAGE_KEY);
    return guardada ? JSON.parse(guardada) : null;
  });
  const [modo, setModo] = useState("login");
  const [formulario, setFormulario] = useState({ correo: "", password: "", nombre: "", adminKey: "", crearAdmin: false });
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const rol = useMemo(() => sesion?.usuario?.rol || "usuario", [sesion]);

  useEffect(() => {
    if (!sesion) return;

    let timer;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        localStorage.removeItem(STORAGE_KEY);
        setSesion(null);
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [sesion]);

  async function manejarSubmit(evento) {
    evento.preventDefault();
    setError("");
    setMensaje("");

    const endpoint = modo === "login" ? "/api/auth/login" : "/api/auth/registro";
    const payload = modo === "login"
      ? { correo: formulario.correo, password: formulario.password }
      : {
          nombre: formulario.nombre,
          correo: formulario.correo,
          password: formulario.password,
          rol: formulario.crearAdmin ? "admin" : "usuario",
          adminKey: formulario.adminKey || undefined,
        };

    try {
      const respuesta = await fetch(`${BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || "No se pudo completar la solicitud");
      }

      const nuevaSesion = { token: datos.token, usuario: datos.usuario };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaSesion));
      setSesion(nuevaSesion);
      setMensaje(modo === "login" ? "Inicio de sesión correcto" : "Registro correcto");
    } catch (err) {
      setError(err.message);
    }
  }

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  }

  function cerrarSesion() {
    localStorage.removeItem(STORAGE_KEY);
    setSesion(null);
    setFormulario({ correo: "", password: "", nombre: "", adminKey: "", crearAdmin: false });
  }

  if (!sesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-linear-to-b from-blue-50 to-white px-4">
        <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-8 shadow-lg shadow-blue-900/5">
          <h1 className="text-2xl font-semibold text-blue-950">{modo === "login" ? "Inicia sesión" : "Registro"}</h1>
          <p className="mt-2 text-sm text-blue-600/70">
            {modo === "login"
              ? "Accede con tu correo y contraseña para usar el sistema."
              : "Solo un administrador puede crear nuevos usuarios."}
          </p>

          <form onSubmit={manejarSubmit} className="mt-6 space-y-3">
            {modo === "registro" && (
              <div>
                <label className="block text-sm font-medium text-blue-950">Nombre</label>
                <input
                  name="nombre"
                  value={formulario.nombre}
                  onChange={manejarCambio}
                  className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-blue-950">Correo</label>
              <input
                name="correo"
                type="email"
                value={formulario.correo}
                onChange={manejarCambio}
                className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-950">Contraseña</label>
              <input
                name="password"
                type="password"
                value={formulario.password}
                onChange={manejarCambio}
                className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm"
                required
              />
            </div>

            {modo === "registro" && (
              <>
                <label className="flex items-center gap-2 text-sm font-medium text-blue-950">
                  <input
                    type="checkbox"
                    name="crearAdmin"
                    checked={formulario.crearAdmin}
                    onChange={(evento) => setFormulario((actual) => ({ ...actual, crearAdmin: evento.target.checked }))}
                  />
                  Crear como administrador
                </label>
                <div>
                  <label className="block text-sm font-medium text-blue-950">Clave de administrador</label>
                  <input
                    name="adminKey"
                    type="password"
                    value={formulario.adminKey}
                    onChange={manejarCambio}
                    className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm"
                    placeholder="ADMIN123"
                  />
                </div>
              </>
            )}

            {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
            {mensaje && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{mensaje}</p>}

            <button type="submit" className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
              {modo === "login" ? "Ingresar" : "Crear usuario"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-sm text-blue-700">
            <button onClick={() => { setModo(modo === "login" ? "registro" : "login"); setError(""); setMensaje(""); }} className="font-medium hover:underline">
              {modo === "login" ? "Crear cuenta" : "Ya tengo cuenta"}
            </button>
            <span>Sesión cerrada automáticamente en 10 minutos</span>
          </div>
        </div>
      </div>
    );
  }

  const paginasPermitidas = Object.entries(PAGINAS).filter(([, config]) => config.roles.includes(rol));
  const paginaActual = paginasPermitidas.find(([clave]) => clave === pagina) ? pagina : paginasPermitidas[0]?.[0] || "transacciones";
  const Componente = PAGINAS[paginaActual]?.Componente || Transacciones;

  return (
    <div className="min-h-screen bg-linear-to-b from-blue-50 to-white px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-1.5 rounded-full bg-blue-600" />
            <div>
              <h1 className="text-2xl font-semibold text-blue-950">Sistema CRUD</h1>
              <p className="text-sm text-blue-600/70">
                Sesión activa como {sesion.usuario?.nombre || sesion.usuario?.correo || "usuario"} ({rol}).
              </p>
            </div>
          </div>
          <button onClick={cerrarSesion} className="rounded-md border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
            Cerrar sesión
          </button>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2">
          {paginasPermitidas.map(([clave, { etiqueta }]) => (
            <button
              key={clave}
              onClick={() => setPagina(clave)}
              className={
                paginaActual === clave
                  ? "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm"
                  : "rounded-md bg-white px-4 py-2 text-sm font-medium text-blue-700 border border-blue-100 hover:bg-blue-50"
              }
            >
              {etiqueta}
            </button>
          ))}
        </nav>
      </div>

      <Componente />
    </div>
  );
}

export default App;
