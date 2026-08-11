export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const STORAGE_KEY = "sistema-crud-auth";

export function obtenerAuthHeaders() {
  const sesion = localStorage.getItem(STORAGE_KEY);
  if (!sesion) return { "Content-Type": "application/json" };

  const parsed = JSON.parse(sesion);
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${parsed.token}`,
  };
}
