import { createContext, useContext, useReducer } from "react";
import { api } from "../api/client";

// Context API + useReducer: estado global de autenticación
const AuthContext = createContext(null);

const leerUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem("eco_usuario"));
  } catch {
    return null;
  }
};

const estadoInicial = { usuario: leerUsuario(), cargando: false, error: null };

function reducer(state, action) {
  switch (action.type) {
    case "LOGIN_INICIO":
      return { ...state, cargando: true, error: null };
    case "LOGIN_OK":
      return { usuario: action.usuario, cargando: false, error: null };
    case "LOGIN_ERROR":
      return { ...state, cargando: false, error: action.error };
    case "LOGOUT":
      return { usuario: null, cargando: false, error: null };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, estadoInicial);

  const login = async (email, password) => {
    dispatch({ type: "LOGIN_INICIO" });
    try {
      const { data } = await api.post("/api/auth/login", { email, password });
      localStorage.setItem("eco_token", data.token);
      localStorage.setItem("eco_usuario", JSON.stringify(data.usuario));
      dispatch({ type: "LOGIN_OK", usuario: data.usuario });
      return true;
    } catch (e) {
      dispatch({ type: "LOGIN_ERROR", error: e.response?.data?.error || "Error de conexión" });
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("eco_token");
    localStorage.removeItem("eco_usuario");
    dispatch({ type: "LOGOUT" });
  };

  return <AuthContext.Provider value={{ ...state, login, logout }}>{children}</AuthContext.Provider>;
}

// Hook personalizado que consume el contexto con useContext
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
