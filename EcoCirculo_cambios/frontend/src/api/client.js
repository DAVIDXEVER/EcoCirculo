import axios from "axios";

// Instancia única de Axios con la URL base de la API
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
  timeout: 60000, // el plan gratuito de Render puede tardar en despertar
});

// Interceptor de petición: agrega el token JWT guardado en cada llamada
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("eco_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Interceptor de respuesta: si el token venció, se limpia la sesión
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("eco_token")) {
      localStorage.removeItem("eco_token");
      localStorage.removeItem("eco_usuario");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Extrae un mensaje legible de un error de Axios
export const mensajeError = (e) => e.response?.data?.error || "No se pudo conectar con el servidor";
