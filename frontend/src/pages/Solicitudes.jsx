import { useCallback, useEffect, useReducer, useState } from "react";
import { api, mensajeError } from "../api/client";
import { useAuth } from "../context/AuthContext";

const LOCALIDADES = ["Chapinero", "Usaquén", "Suba", "Teusaquillo", "Kennedy", "Fontibón", "Engativá"];

// useReducer: estado de la lista de solicitudes (carga, éxito, error)
function reducer(state, action) {
  switch (action.type) {
    case "CARGANDO":
      return { ...state, cargando: true, error: null };
    case "OK":
      return { items: action.items, cargando: false, error: null };
    case "ERROR":
      return { ...state, cargando: false, error: action.error };
    default:
      return state;
  }
}

export default function Solicitudes() {
  const { usuario } = useAuth();
  const [state, dispatch] = useReducer(reducer, { items: [], cargando: true, error: null });
  const [materiales, setMateriales] = useState([]);
  const [form, setForm] = useState({ direccion: "", localidad: "Chapinero", materialId: 1, pesoEstimadoKg: "", fechaProgramada: "" });
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    dispatch({ type: "CARGANDO" });
    try {
      const { data } = await api.get("/api/solicitudes");
      dispatch({ type: "OK", items: data });
    } catch (e) {
      dispatch({ type: "ERROR", error: mensajeError(e) });
    }
  }, []);

  useEffect(() => {
    cargar();
    api.get("/api/materiales").then((r) => setMateriales(r.data)).catch(() => {});
  }, [cargar]);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const crear = async (e) => {
    e.preventDefault();
    setAviso(null);
    try {
      await api.post("/api/solicitudes", form);
      setForm({ ...form, direccion: "", pesoEstimadoKg: "", fechaProgramada: "" });
      setAviso({ tipo: "ok", texto: "Solicitud creada correctamente" });
      cargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: mensajeError(err) });
    }
  };

  // Acciones según el rol
  const accion = async (peticion) => {
    setAviso(null);
    try {
      await peticion();
      cargar();
    } catch (err) {
      setAviso({ tipo: "error", texto: mensajeError(err) });
    }
  };
  const tomar = (id) => accion(() => api.patch(`/api/solicitudes/${id}/tomar`));
  const avanzar = (id, estado) => accion(() => api.patch(`/api/solicitudes/${id}/estado`, { estado }));
  const cancelar = (id) => accion(() => api.delete(`/api/solicitudes/${id}`));

  return (
    <section>
      <h2>Solicitudes de recolección</h2>
      {aviso && <p className={aviso.tipo === "ok" ? "ok" : "error"} role="status">{aviso.texto}</p>}

      {usuario.rol === "generador" && (
        <form onSubmit={crear} className="tarjeta formulario">
          <h3>Nueva solicitud</h3>
          <label>Dirección
            <input name="direccion" value={form.direccion} onChange={cambiar} required />
          </label>
          <label>Localidad
            <select name="localidad" value={form.localidad} onChange={cambiar}>
              {LOCALIDADES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>Material
            <select name="materialId" value={form.materialId} onChange={cambiar}>
              {materiales.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </label>
          <label>Peso estimado (kg)
            <input name="pesoEstimadoKg" type="number" min="0.1" step="0.1" value={form.pesoEstimadoKg} onChange={cambiar} required />
          </label>
          <label>Fecha programada
            <input name="fechaProgramada" type="date" value={form.fechaProgramada} onChange={cambiar} />
          </label>
          <button type="submit">Solicitar recolección</button>
        </form>
      )}

      {state.cargando && <p>Cargando...</p>}
      {state.error && <p className="error">{state.error}</p>}
      {!state.cargando && state.items.length === 0 && <p>No hay solicitudes para mostrar.</p>}

      <ul className="lista">
        {state.items.map((s) => (
          <li key={s.id} className="tarjeta">
            <div>
              <strong>#{s.id} · {s.material}</strong> — {s.pesoEstimadoKg} kg
              <br />
              <small>{s.direccion} ({s.localidad}) · {s.fechaProgramada || "sin fecha"}</small>
            </div>
            <span className={`estado ${s.estado}`}>{s.estado.replace("_", " ")}</span>
            <div className="acciones">
              {usuario.rol === "generador" && s.estado === "pendiente" && <button onClick={() => cancelar(s.id)}>Cancelar</button>}
              {usuario.rol === "reciclador" && s.estado === "pendiente" && <button onClick={() => tomar(s.id)}>Tomar</button>}
              {usuario.rol === "reciclador" && s.estado === "asignada" && <button onClick={() => avanzar(s.id, "en_camino")}>Salir a recoger</button>}
              {usuario.rol === "reciclador" && s.estado === "en_camino" && <button onClick={() => avanzar(s.id, "recogida")}>Marcar recogida</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
