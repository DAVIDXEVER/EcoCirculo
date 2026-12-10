import "dotenv/config";

const PORT = process.env.PORT || 4000;

try {
  // Se importa después de cargar .env, porque db.js necesita DATABASE_URL
  const { iniciarDb } = await import("./db.js");
  const { app } = await import("./app.js");
  await iniciarDb();
  app.listen(PORT, () => {
    console.log(`API EcoCírculo en http://localhost:${PORT}`);
    console.log(`Swagger UI en http://localhost:${PORT}/api-docs`);
  });
} catch (e) {
  console.error("No se pudo iniciar la API:", e.message);
  process.exit(1);
}
