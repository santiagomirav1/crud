import { useEffect, useState } from "react";
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  obtenerUsuarios,
} from "../api/usuarios";

const FORMULARIO_VACIO = { nombre: "", correo: "", password: "" };

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [error, setError] = useState("");

  async function cargarUsuarios() {
    const datos = await obtenerUsuarios();
    setUsuarios(datos);
  }

  useEffect(() => {
    cargarUsuarios();
  }, []);

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  function editar(usuario) {
    setEditandoId(usuario.id);
    setFormulario({ nombre: usuario.nombre, correo: usuario.correo, password: "" });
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

    const datos = { nombre: formulario.nombre, correo: formulario.correo };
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
