import { useEffect, useState } from "react";
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  obtenerUsuarios,
} from "../api/usuarios";
import { obtenerBancos } from "../api/bancos";

const FORMULARIO_VACIO = { nombre: "", correo: "", password: "", bancoId: "", esAdmin: false };

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [bancos, setBancos] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [error, setError] = useState("");

  async function cargarUsuarios() {
    const datos = await obtenerUsuarios();
    setUsuarios(datos);
  }

  async function cargarBancos() {
    const datos = await obtenerBancos();
    setBancos(datos);
  }

  useEffect(() => {
    cargarUsuarios();
    cargarBancos();
  }, []);

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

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

  function cancelarEdicion() {
    setEditandoId(null);
    setFormulario(FORMULARIO_VACIO);
  }

  async function eliminar(id) {
    await eliminarUsuario(id);
    await cargarUsuarios();
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setError("");

    const datos = {
      nombre: formulario.nombre,
      correo: formulario.correo,
      bancoId: formulario.bancoId || null,
      rol: formulario.esAdmin ? "admin" : "usuario",
    };
    if (!editandoId || formulario.password) {
      datos.password = formulario.password;
    }

    const respuesta = editandoId
      ? await actualizarUsuario(editandoId, datos)
      : await crearUsuario(datos);

    if (respuesta.error) {
      setError(respuesta.error);
      return;
    }

    cancelarEdicion();
    await cargarUsuarios();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={enviarFormulario}
        className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-blue-100 bg-white p-6 shadow-md shadow-blue-900/5"
      >
        <div>
          <label className="block text-sm font-medium text-blue-950">Nombre</label>
          <input
            name="nombre"
            value={formulario.nombre}
            onChange={manejarCambio}
            placeholder="Ana Torres"
            required
            className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-blue-950">Correo</label>
          <input
            name="correo"
            type="email"
            value={formulario.correo}
            onChange={manejarCambio}
            placeholder="ana@empresa.com"
            required
            className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-medium text-blue-950">Banco asociado</label>
          <select
            name="bancoId"
            value={formulario.bancoId}
            onChange={manejarCambio}
            className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Sin asignar</option>
            {bancos.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombreBanco}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2">
          <label className="flex items-center gap-2 text-sm font-medium text-blue-950">
            <input
              type="checkbox"
              name="esAdmin"
              checked={formulario.esAdmin}
              onChange={(evento) => setFormulario((anterior) => ({ ...anterior, esAdmin: evento.target.checked }))}
            />
            Es administrador
          </label>
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-medium text-blue-950">
            Password {editandoId && <span className="font-normal text-blue-400">(déjalo vacío para no cambiarla)</span>}
          </label>
          <input
            name="password"
            type="password"
            value={formulario.password}
            onChange={manejarCambio}
            placeholder="••••••••"
            required={!editandoId}
            className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {error && (
          <p className="col-span-2 rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="col-span-2 flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            {editandoId ? "Guardar cambios" : "Crear usuario"}
          </button>
          {editandoId && (
            <button
              type="button"
              onClick={cancelarEdicion}
              className="rounded-md bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <table className="mt-8 w-full overflow-hidden rounded-xl border border-blue-100 bg-white shadow-md shadow-blue-900/5">
        <thead className="bg-blue-700 text-left text-sm text-white">
          <tr>
            <th className="px-4 py-3 font-medium">Nombre</th>
            <th className="px-4 py-3 font-medium">Correo</th>
            <th className="px-4 py-3 font-medium">Rol</th>
            <th className="px-4 py-3 font-medium">Banco</th>
            <th className="px-4 py-3 font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((usuario) => (
            <tr
              key={usuario.id}
              className="border-t border-blue-50 text-sm text-blue-950 hover:bg-blue-50/60"
            >
              <td className="px-4 py-2 font-medium">{usuario.nombre}</td>
              <td className="px-4 py-2">{usuario.correo}</td>
              <td className="px-4 py-2">
                <span
                  className={
                    usuario.rol === "admin"
                      ? "rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                      : "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                  }
                >
                  {usuario.rol}
                </span>
              </td>
              <td className="px-4 py-2 text-blue-600/70">{usuario.banco ? usuario.banco.nombreBanco : "Sin asignar"}</td>
              <td className="px-4 py-2">
                <button
                  onClick={() => editar(usuario)}
                  className="mr-3 font-medium text-blue-600 hover:text-blue-800 hover:underline"
                >
                  Editar
                </button>
                <button
                  onClick={() => eliminar(usuario.id)}
                  className="font-medium text-red-500 hover:text-red-700 hover:underline"
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Usuarios;
