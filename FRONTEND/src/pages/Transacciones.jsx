import { useEffect, useMemo, useState } from "react";
import {
  actualizarTransaccion,
  crearTransaccion,
  eliminarTransaccion,
  obtenerTransacciones,
} from "../api/transacciones";
import { obtenerUsuarios } from "../api/usuarios";
import { obtenerBancos } from "../api/bancos";
import { STORAGE_KEY } from "../api/http";

const FORMULARIO_VACIO = {
  codigo: "",
  tipo: "CREDITO",
  monto: "",
  impacto: "",
  usuarioId: "",
  bancoId: "",
};

function Transacciones() {
  const [transacciones, setTransacciones] = useState([]);
  const sesion = useMemo(() => {
    const guardada = localStorage.getItem(STORAGE_KEY);
    return guardada ? JSON.parse(guardada) : null;
  }, []);
  const esAdmin = sesion?.usuario?.rol === "admin";
  const [usuarios, setUsuarios] = useState([]);
  const [bancos, setBancos] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [error, setError] = useState("");

  async function cargarTransacciones() {
    const datos = await obtenerTransacciones();
    setTransacciones(datos);
  }

  async function cargarUsuarios() {
    const datos = await obtenerUsuarios();
    setUsuarios(datos);
  }

  async function cargarBancos() {
    const datos = await obtenerBancos();
    setBancos(datos);
  }

  useEffect(() => {
    cargarTransacciones();
    cargarUsuarios();
    cargarBancos();
  }, []);

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  function editar(transaccion) {
    setEditandoId(transaccion.id);
    setFormulario({
      codigo: transaccion.codigo,
      tipo: transaccion.tipo,
      monto: transaccion.monto,
      impacto: transaccion.impacto,
      usuarioId: transaccion.usuarioId ?? "",
      bancoId: transaccion.bancoId ?? "",
    });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setFormulario(FORMULARIO_VACIO);
  }

  async function eliminar(id) {
    await eliminarTransaccion(id);
    await cargarTransacciones();
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setError("");

    const datos = {
      codigo: formulario.codigo,
      tipo: formulario.tipo,
      monto: Number(formulario.monto),
      impacto: Number(formulario.impacto),
      usuarioId: formulario.usuarioId || null,
      bancoId: formulario.bancoId || null,
    };

    if (!esAdmin) {
      delete datos.usuarioId;
    }

    const respuesta = editandoId
      ? await actualizarTransaccion(editandoId, datos)
      : await crearTransaccion(datos);

    if (respuesta.error) {
      setError(respuesta.error);
      return;
    }

    cancelarEdicion();
    await cargarTransacciones();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={enviarFormulario}
        className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-blue-100 bg-white p-6 shadow-md shadow-blue-900/5"
      >
          <div>
            <label className="block text-sm font-medium text-blue-950">Código</label>
            <input
              name="codigo"
              value={formulario.codigo}
              onChange={manejarCambio}
              placeholder="T005"
              required
              className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-950">Tipo</label>
            <select
              name="tipo"
              value={formulario.tipo}
              onChange={manejarCambio}
              className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="CREDITO">CREDITO</option>
              <option value="DEBITO">DEBITO</option>
              <option value="TRANSFERENCIA">TRANSFERENCIA</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-950">Monto</label>
            <input
              name="monto"
              type="number"
              value={formulario.monto}
              onChange={manejarCambio}
              required
              className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-950">Impacto</label>
            <input
              name="impacto"
              type="number"
              step="0.01"
              value={formulario.impacto}
              onChange={manejarCambio}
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

          {esAdmin && (
            <div className="col-span-2">
              <label className="block text-sm font-medium text-blue-950">Usuario responsable</label>
              <select
                name="usuarioId"
                value={formulario.usuarioId}
                onChange={manejarCambio}
                className="mt-1 w-full rounded-md border border-blue-200 px-3 py-2 text-sm text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Sin asignar</option>
                {usuarios.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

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
              {editandoId ? "Guardar cambios" : "Crear transacción"}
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
            <th className="px-4 py-3 font-medium">Código</th>
            <th className="px-4 py-3 font-medium">Tipo</th>
            <th className="px-4 py-3 font-medium">Monto</th>
            <th className="px-4 py-3 font-medium">Impacto</th>
            <th className="px-4 py-3 font-medium">Banco</th>
            <th className="px-4 py-3 font-medium">Usuario</th>
            <th className="px-4 py-3 font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {transacciones.map((transaccion) => (
            <tr
              key={transaccion.id}
              className="border-t border-blue-50 text-sm text-blue-950 hover:bg-blue-50/60"
            >
              <td className="px-4 py-2 font-medium">{transaccion.codigo}</td>
              <td className="px-4 py-2">
                <span
                  className={
                    transaccion.tipo === "CREDITO"
                      ? "rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700"
                      : "rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700"
                  }
                >
                  {transaccion.tipo}
                </span>
              </td>
              <td className="px-4 py-2">{transaccion.monto}</td>
              <td className="px-4 py-2">{transaccion.impacto}</td>
              <td className="px-4 py-2 text-blue-600/70">
                {transaccion.banco ? transaccion.banco.nombreBanco : "Sin asignar"}
              </td>
              <td className="px-4 py-2 text-blue-600/70">
                {transaccion.usuario ? transaccion.usuario.nombre : "Sin asignar"}
              </td>
              <td className="px-4 py-2">
                {esAdmin ? (
                  <>
                    <button
                      onClick={() => editar(transaccion)}
                      className="mr-3 font-medium text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => eliminar(transaccion.id)}
                      className="font-medium text-red-500 hover:text-red-700 hover:underline"
                    >
                      Eliminar
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-blue-500">Solo lectura</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Transacciones;
