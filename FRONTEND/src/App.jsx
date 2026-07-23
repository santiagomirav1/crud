import { useState } from "react";
import Transacciones from "./pages/Transacciones";
import Usuarios from "./pages/Usuarios";

const PAGINAS = {
  transacciones: { etiqueta: "Transacciones", Componente: Transacciones },
  usuarios: { etiqueta: "Usuarios", Componente: Usuarios },
};

function App() {
  const [pagina, setPagina] = useState("transacciones");
  const { Componente } = PAGINAS[pagina];

  return (
    <div className="min-h-screen bg-linear-to-b from-blue-50 to-white px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <div className="h-10 w-1.5 rounded-full bg-blue-600" />
          <div>
            <h1 className="text-2xl font-semibold text-blue-950">Sistema CRUD</h1>
            <p className="text-sm text-blue-600/70">
              Frontend (React + Vite + Tailwind) hablando con el backend (Express) por HTTP/JSON.
            </p>
          </div>
        </div>

        <nav className="mt-6 flex gap-2">
          {Object.entries(PAGINAS).map(([clave, { etiqueta }]) => (
            <button
              key={clave}
              onClick={() => setPagina(clave)}
              className={
                pagina === clave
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
