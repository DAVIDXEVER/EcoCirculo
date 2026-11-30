// Almacén de datos en memoria (para fines académicos).
// En producción se reemplaza por PostgreSQL + PostGIS, como se plantea en la Entrega 1.
import bcrypt from "bcryptjs";

const hash = (p) => bcrypt.hashSync(p, 8);

export const db = {
  usuarios: [
    { id: 1, nombre: "Laura Gómez", email: "generador@eco.co", password: hash("Eco12345"), rol: "generador" },
    { id: 2, nombre: "Carlos Pérez", email: "reciclador@eco.co", password: hash("Eco12345"), rol: "reciclador" },
    { id: 3, nombre: "Administrador EcoCírculo", email: "admin@eco.co", password: hash("Eco12345"), rol: "admin" },
  ],
  // Precio por kilogramo (COP) vigente para cada material
  materiales: [
    { id: 1, nombre: "Cartón", precioKg: 450, factorCO2: 0.9 },
    { id: 2, nombre: "Papel", precioKg: 500, factorCO2: 1.1 },
    { id: 3, nombre: "Plástico PET", precioKg: 900, factorCO2: 1.5 },
    { id: 4, nombre: "Vidrio", precioKg: 150, factorCO2: 0.3 },
    { id: 5, nombre: "Metal", precioKg: 1200, factorCO2: 4.0 },
  ],
  // estados: pendiente -> asignada -> en_camino -> recogida -> completada | cancelada
  solicitudes: [
    {
      id: 1,
      generadorId: 1,
      direccion: "Cra 7 # 45-10, Chapinero, Bogotá",
      localidad: "Chapinero",
      materialId: 3,
      pesoEstimadoKg: 12,
      fechaProgramada: "2026-12-03",
      estado: "pendiente",
      recicladorId: null,
    },
  ],
  pesajes: [],
  seq: { usuarios: 4, solicitudes: 2, pesajes: 1 },
};

export const ESTADOS = ["pendiente", "asignada", "en_camino", "recogida", "completada", "cancelada"];
export const LOCALIDADES_COBERTURA = ["Chapinero", "Usaquén", "Suba", "Teusaquillo", "Kennedy", "Fontibón", "Engativá"];
