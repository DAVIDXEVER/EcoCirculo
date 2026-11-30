import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Solicitudes from "./pages/Solicitudes";
import Pesajes from "./pages/Pesajes";

// Diseño común de las páginas privadas: barra de navegación + contenido de la ruta hija
function Layout() {
  return (
    <>
      <Navbar />
      <main className="contenido">
        <Outlet />
      </main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Rutas privadas (requieren sesión) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="solicitudes" element={<Solicitudes />} />
          {/* Ruta restringida por rol */}
          <Route element={<ProtectedRoute roles={["reciclador"]} />}>
            <Route path="pesajes" element={<Pesajes />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
