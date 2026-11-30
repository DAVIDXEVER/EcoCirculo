import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const salir = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <span className="marca">♻ EcoCírculo</span>
      <nav>
        <NavLink to="/" end>Impacto</NavLink>
        <NavLink to="/solicitudes">Solicitudes</NavLink>
        {usuario.rol === "reciclador" && <NavLink to="/pesajes">Pesajes</NavLink>}
      </nav>
      <div className="sesion">
        <span>{usuario.nombre} ({usuario.rol})</span>
        <button onClick={salir}>Salir</button>
      </div>
    </header>
  );
}
