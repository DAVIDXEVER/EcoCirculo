import { useEffect, useState } from "react";
import { api, mensajeError } from "../api/client";

export default function Pesajes() {
  const [pesajes, setPesajes] = useState([]);
  const [pendientes, setPendientes] = useState([]); // solicitudes listas para pesar
  const [form, setForm] = useState({ solicitudId: "", pesoKg: "" });
  const [aviso, setAviso] = useState(null);

  const cargar = async () => {
    try {
      const [p, s] = await Promise.all([api.get("/api/pesajes"), api.get("/api/solicitudes")]);
      setPesajes(p.data);
      // Regla de negocio: solo en estado en_camino o recogida y asignadas al reciclador
      setPendientes(s.data.filter((x) => ["en_camino", "recogida"].includes(x.estado)));
    } catch (e) {
      setAviso({ tipo: "error", texto: mensajeError(e) });
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const registrar = async (e) => {
    e.preventDefault();
    setAviso(null);
    try {
      const { data } = await api.post("/api/pesajes", form);
      setAviso({ tipo: "ok", texto: `Pesaje registrado. Valor liquidado: $${data.valorLiquidado.toLocaleString("es-CO")} COP` });
      setForm({ solicitudId: "", pesoKg: "" });
      cargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: mensajeError(err) });
    }
  };

  return (
    <section>
      <h2>Registro de pesajes</h2>
      {aviso && <p className={aviso.tipo === "ok" ? "ok" : "error"} role="status">{aviso.texto}</p>}

      <form onSubmit={registrar} className="tarjeta formulario">
        <label>Solicitud
          <select value={form.solicitudId} onChange={(e) => setForm({ ...form, solicitudId: e.target.value })} required>
            <option value="">Selecciona...</option>
            {pendientes.map((s) => <option key={s.id} value={s.id}>#{s.id} · {s.material} · {s.direccion}</option>)}
          </select>
        </label>
        <label>Peso real (kg)
          <input type="number" min="0.1" step="0.1" value={form.pesoKg} onChange={(e) => setForm({ ...form, pesoKg: e.target.value })} required />
        </label>
        <button type="submit">Registrar y liquidar</button>
      </form>

      <table className="tabla">
        <thead>
          <tr><th>#</th><th>Material</th><th>Peso (kg)</th><th>Precio/kg</th><th>Valor</th><th>Fecha</th></tr>
        </thead>
        <tbody>
          {pesajes.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td><td>{p.material}</td><td>{p.pesoKg}</td>
              <td>${p.precioKg.toLocaleString("es-CO")}</td>
              <td>${p.valorLiquidado.toLocaleString("es-CO")}</td>
              <td>{new Date(p.fecha).toLocaleDateString("es-CO")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
