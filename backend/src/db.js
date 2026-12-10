// Conexión a PostgreSQL, creación de tablas y datos iniciales.
import pg from "pg";
import bcrypt from "bcryptjs";

// NUMERIC llega como texto desde PostgreSQL: se convierte a número
pg.types.setTypeParser(1700, Number);

if (!process.env.DATABASE_URL) throw new Error("Falta la variable de entorno DATABASE_URL");

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
// Sin este manejador, una conexión inactiva que se cae detendría el servidor
pool.on("error", (e) => console.error("Error en la conexión a la base de datos:", e.message));

export const query = async (sql, params) => (await pool.query(sql, params)).rows;

export const LOCALIDADES_COBERTURA = ["Chapinero", "Usaquén", "Suba", "Teusaquillo", "Kennedy", "Fontibón", "Engativá"];

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id       SERIAL PRIMARY KEY,
  nombre   TEXT NOT NULL,
  email    TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  rol      TEXT NOT NULL CHECK (rol IN ('generador','reciclador','admin'))
);
CREATE TABLE IF NOT EXISTS materiales (
  id        INTEGER PRIMARY KEY,
  nombre    TEXT NOT NULL UNIQUE,
  precio_kg NUMERIC(10,2) NOT NULL CHECK (precio_kg > 0),
  factor_co2 NUMERIC(6,2) NOT NULL
);
CREATE TABLE IF NOT EXISTS solicitudes (
  id               SERIAL PRIMARY KEY,
  generador_id     INTEGER NOT NULL REFERENCES usuarios(id),
  reciclador_id    INTEGER REFERENCES usuarios(id),
  material_id      INTEGER NOT NULL REFERENCES materiales(id),
  direccion        TEXT NOT NULL,
  localidad        TEXT NOT NULL,
  peso_estimado_kg NUMERIC(10,2) NOT NULL CHECK (peso_estimado_kg > 0),
  fecha_programada DATE,
  estado           TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','asignada','en_camino','recogida','completada','cancelada'))
);
CREATE TABLE IF NOT EXISTS pesajes (
  id              SERIAL PRIMARY KEY,
  solicitud_id    INTEGER NOT NULL UNIQUE REFERENCES solicitudes(id),
  reciclador_id   INTEGER NOT NULL REFERENCES usuarios(id),
  peso_kg         NUMERIC(10,2) NOT NULL CHECK (peso_kg > 0),
  precio_kg       NUMERIC(10,2) NOT NULL,
  valor_liquidado NUMERIC(14,2) NOT NULL,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now()
);`;

export async function iniciarDb() {
  await pool.query(ESQUEMA);

  await pool.query(`INSERT INTO materiales (id, nombre, precio_kg, factor_co2) VALUES
    (1,'Cartón',450,0.9), (2,'Papel',500,1.1), (3,'Plástico PET',900,1.5),
    (4,'Vidrio',150,0.3), (5,'Metal',1200,4.0)
    ON CONFLICT (id) DO NOTHING`);

  // Usuarios de demostración
  const clave = bcrypt.hashSync("Eco12345", 8);
  await pool.query(
    `INSERT INTO usuarios (nombre, email, password, rol) VALUES
      ('Laura Gómez','generador@eco.co',$1,'generador'),
      ('Carlos Pérez','reciclador@eco.co',$1,'reciclador'),
      ('Administrador EcoCírculo','admin@eco.co',$1,'admin')
      ON CONFLICT (email) DO NOTHING`,
    [clave]
  );
}
