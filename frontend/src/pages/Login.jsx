import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  // useState: estado local del formulario
  const [email, setEmail] = useState("generador@eco.co");
  const [password, setPassword] = useState("Eco12345");
  const { usuario, login, cargando, error } = useAuth();
  const navigate = useNavigate();

  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (e) => {
    e.preventDefault();
    if (await login(email, password)) navigate("/");
  };

  return (
    <main className="login">
      <form onSubmit={enviar} className="tarjeta">
        <h1>♻ EcoCírculo Bogotá</h1>
        <p>Ingresa para gestionar tus recolecciones.</p>
        <label>
          Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={cargando}>{cargando ? "Ingresando..." : "Ingresar"}</button>
        <small>Demo: generador@eco.co · reciclador@eco.co · admin@eco.co (clave Eco12345)</small>
      </form>
    </main>
  );
}
