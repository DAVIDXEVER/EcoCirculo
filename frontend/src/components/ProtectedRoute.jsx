import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Ruta protegida: exige sesión y, opcionalmente, un rol permitido
export default function ProtectedRoute({ roles }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />;
  return <Outlet />;
}
