import { BASE_URL, obtenerAuthHeaders } from "./http";

const RESOURCE_URL = `${BASE_URL}/api/usuarios`;

export async function obtenerUsuarios() {
  const respuesta = await fetch(`${RESOURCE_URL}/`, {
    headers: obtenerAuthHeaders(),
  });
  return respuesta.json();
}

export async function crearUsuario(datos) {
  const respuesta = await fetch(`${RESOURCE_URL}/`, {
    method: "POST",
    headers: obtenerAuthHeaders(),
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function actualizarUsuario(id, datos) {
  const respuesta = await fetch(`${RESOURCE_URL}/${id}`, {
    method: "PUT",
    headers: obtenerAuthHeaders(),
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function eliminarUsuario(id) {
  const respuesta = await fetch(`${RESOURCE_URL}/${id}`, {
    method: "DELETE",
    headers: obtenerAuthHeaders(),
  });
  return respuesta.json();
}
