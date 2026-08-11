import { BASE_URL, obtenerAuthHeaders } from "./http";

const RESOURCE_URL = `${BASE_URL}/api/transacciones`;

export async function obtenerTransacciones() {
  const respuesta = await fetch(`${RESOURCE_URL}/`, {
    headers: obtenerAuthHeaders(),
  });
  return respuesta.json();
}

export async function crearTransaccion(datos) {
  const respuesta = await fetch(`${RESOURCE_URL}/`, {
    method: "POST",
    headers: obtenerAuthHeaders(),
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function actualizarTransaccion(id, datos) {
  const respuesta = await fetch(`${RESOURCE_URL}/${id}`, {
    method: "PUT",
    headers: obtenerAuthHeaders(),
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function eliminarTransaccion(id) {
  const respuesta = await fetch(`${RESOURCE_URL}/${id}`, {
    method: "DELETE",
    headers: obtenerAuthHeaders(),
  });
  return respuesta.json();
}
