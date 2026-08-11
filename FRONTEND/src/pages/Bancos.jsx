import { useEffect, useState } from "react";
import {
  actualizarBanco,
  crearBanco,
  eliminarBanco,
  obtenerBancos,
} from "../api/bancos";

const FORMULARIO_VACIO = { nombreBanco: "" };

function Bancos() {
  const [bancos, setBancos] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [error, setError] = useState("");

  async function cargarBancos() {
    const datos = await obtenerBancos();
    setBancos(datos);
  }

  useEffect(() => {
    cargarBancos();
  }, []);

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  function editar(banco) {
    setEditandoId(banco.id);
    setFormulario({ nombreBanco: banco.nombreBanco });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setFormulario(FORMULARIO_VACIO);
  }

  async function eliminar(id) {
    await eliminarBanco(id);
    await cargarBancos();
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setError("");

    const datos = { nombreBanco: formulario.nombreBanco };
    const respuesta = editandoId
      ? await actualizarBanco(editandoId, datos)
      : await crearBanco(datos);

    if (respuesta.error) {
      setError(respuesta.error);
      return;
    }

    cancelarEdicion();
    await cargarBancos();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={enviarFormulario}
        className="mt-6 rounded-xl border border-blue-100 bg-white p-6 shadow-md shadow-blue-900/5"
      >
        <div>
          <label className="block text-sm font-medium text-blue-950">Nombre del banco</label>
          <input
            name="nombreBanco"
            value={formulario.nombreBanco}
            onChange={manejarCambio}
            placeholder="Banco Popular"
            required
            className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            {editandoId ? "Guardar cambios" : "Crear banco"}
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
            <th className="px-4 py-3 font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {bancos.map((banco) => (
            <tr
              key={banco.id}
              className="border-t border-blue-50 text-sm text-blue-950 hover:bg-blue-50/60"
            >
              <td className="px-4 py-2 font-medium">{banco.nombreBanco}</td>
              <td className="px-4 py-2">
                <button
                  onClick={() => editar(banco)}
                  className="mr-3 font-medium text-blue-600 hover:text-blue-800 hover:underline"
                >
                  Editar
                </button>
                <button
                  onClick={() => eliminar(banco.id)}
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

export default Bancos;
