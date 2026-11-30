import { useEffect, useState } from "react";
import { api, mensajeError } from "../api/client";

export default function Dashboard() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  // useEffect: carga los indicadores una sola vez al montar el componente
  useEffect(() => {
    let activo = true;
    api
      .get("/api/impacto")
      .then((res) => activo && setDatos(res.data))
      .catch((e) => activo && setError(mensajeError(e)));
    return () => {
      activo = false; // evita actualizar estado si el componente ya se desmontó
    };
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!datos) return <p>Cargando indicadores...</p>;

  const tarjetas = [
    ["Kg aprovechados", `${datos.kgAprovechados} kg`],
    ["CO₂ evitado", `${datos.co2EvitadoKg} kg`],
    ["Ingresos generados", `$${datos.ingresosGenerados.toLocaleString("es-CO")} COP`],
    ["Recolecciones completadas", datos.recoleccionesCompletadas],
  ];

  return (
    <section>
      <h2>Tablero de impacto</h2>
      <div className="grid">
        {tarjetas.map(([titulo, valor]) => (
          <article key={titulo} className="tarjeta indicador">
            <h3>{titulo}</h3>
            <strong>{valor}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}
