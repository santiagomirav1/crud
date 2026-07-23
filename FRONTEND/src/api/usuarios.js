const BASE_URL = "http://localhost:5000/api/usuarios";

export async function obtenerUsuarios() {
  const respuesta = await fetch(`${BASE_URL}/`);
  return respuesta.json();
}

export async function crearUsuario(datos) {
  const respuesta = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function actualizarUsuario(id, datos) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  return respuesta.json();
}

export async function eliminarUsuario(id) {
  const respuesta = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
  return respuesta.json();
}
