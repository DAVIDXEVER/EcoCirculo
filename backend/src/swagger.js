// Especificación OpenAPI 3.0 de la API de EcoCírculo.
// Se publica con swagger-ui-express en  /api-docs
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const json = (schema) => ({ "application/json": { schema } });
const seguro = [{ bearerAuth: [] }];
const idParam = { name: "id", in: "path", required: true, schema: { type: "integer" } };

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "API EcoCírculo Bogotá",
    version: "1.0.0",
    description:
      "API REST para gestionar solicitudes de recolección, pesajes, liquidación a recicladores e indicadores de impacto.",
  },
  servers: [{ url: "/", description: "Este servidor" }],
  tags: [
    { name: "Autenticación" },
    { name: "Solicitudes" },
    { name: "Pesajes" },
    { name: "Materiales" },
    { name: "Impacto" },
    { name: "Estado" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Error: { type: "object", properties: { error: { type: "string" } } },
      Login: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", example: "generador@eco.co" },
          password: { type: "string", example: "Eco12345" },
        },
      },
      Registro: {
        type: "object",
        required: ["nombre", "email", "password", "rol"],
        properties: {
          nombre: { type: "string" },
          email: { type: "string" },
          password: { type: "string", minLength: 8 },
          rol: { type: "string", enum: ["generador", "reciclador"] },
        },
      },
      NuevaSolicitud: {
        type: "object",
        required: ["direccion", "localidad", "materialId", "pesoEstimadoKg"],
        properties: {
          direccion: { type: "string", example: "Cra 7 # 45-10" },
          localidad: { type: "string", example: "Chapinero" },
          materialId: { type: "integer", example: 3 },
          pesoEstimadoKg: { type: "number", example: 12 },
          fechaProgramada: { type: "string", format: "date", example: "2026-12-03" },
        },
      },
      Solicitud: {
        type: "object",
        properties: {
          id: { type: "integer" },
          generadorId: { type: "integer" },
          direccion: { type: "string" },
          localidad: { type: "string" },
          materialId: { type: "integer" },
          material: { type: "string" },
          pesoEstimadoKg: { type: "number" },
          fechaProgramada: { type: "string", nullable: true },
          estado: {
            type: "string",
            enum: ["pendiente", "asignada", "en_camino", "recogida", "completada", "cancelada"],
          },
          recicladorId: { type: "integer", nullable: true },
        },
      },
      NuevoPesaje: {
        type: "object",
        required: ["solicitudId", "pesoKg"],
        properties: { solicitudId: { type: "integer", example: 1 }, pesoKg: { type: "number", example: 11.5 } },
      },
      Pesaje: {
        type: "object",
        properties: {
          id: { type: "integer" },
          solicitudId: { type: "integer" },
          material: { type: "string" },
          pesoKg: { type: "number" },
          precioKg: { type: "number" },
          valorLiquidado: { type: "number" },
          fecha: { type: "string", format: "date-time" },
        },
      },
      Material: {
        type: "object",
        properties: {
          id: { type: "integer" },
          nombre: { type: "string" },
          precioKg: { type: "number" },
          factorCO2: { type: "number" },
        },
      },
      Impacto: {
        type: "object",
        properties: {
          kgAprovechados: { type: "number" },
          co2EvitadoKg: { type: "number" },
          ingresosGenerados: { type: "number" },
          recoleccionesCompletadas: { type: "integer" },
        },
      },
    },
  },
  paths: {
    "/api/salud": {
      get: { tags: ["Estado"], summary: "Verificar la API y la base de datos", responses: { 200: { description: "Servicio disponible" }, 500: { description: "Sin conexión a la base de datos" } } },
    },
    "/api/auth/registro": {
      post: {
        tags: ["Autenticación"],
        summary: "Registrar un usuario (generador o reciclador)",
        requestBody: { required: true, content: json(ref("Registro")) },
        responses: { 201: { description: "Usuario creado" }, 400: { description: "Datos inválidos" }, 409: { description: "Correo ya registrado" } },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Autenticación"],
        summary: "Iniciar sesión y obtener un token JWT",
        requestBody: { required: true, content: json(ref("Login")) },
        responses: { 200: { description: "Token y datos del usuario" }, 401: { description: "Credenciales incorrectas" } },
      },
    },
    "/api/solicitudes": {
      get: {
        tags: ["Solicitudes"],
        summary: "Listar solicitudes visibles para el rol del usuario",
        security: seguro,
        parameters: [{ name: "estado", in: "query", schema: { type: "string" } }],
        responses: { 200: { description: "Lista de solicitudes", content: json({ type: "array", items: ref("Solicitud") }) } },
      },
      post: {
        tags: ["Solicitudes"],
        summary: "Crear una solicitud de recolección (rol generador)",
        security: seguro,
        requestBody: { required: true, content: json(ref("NuevaSolicitud")) },
        responses: { 201: { description: "Solicitud creada", content: json(ref("Solicitud")) }, 422: { description: "Fuera de cobertura" } },
      },
    },
    "/api/solicitudes/{id}": {
      get: { tags: ["Solicitudes"], summary: "Consultar una solicitud", security: seguro, parameters: [idParam], responses: { 200: { description: "Solicitud", content: json(ref("Solicitud")) }, 404: { description: "No encontrada" } } },
      delete: { tags: ["Solicitudes"], summary: "Cancelar una solicitud pendiente", security: seguro, parameters: [idParam], responses: { 204: { description: "Cancelada" }, 409: { description: "No está pendiente" } } },
    },
    "/api/solicitudes/{id}/tomar": {
      patch: { tags: ["Solicitudes"], summary: "El reciclador toma una solicitud pendiente", security: seguro, parameters: [idParam], responses: { 200: { description: "Solicitud asignada" }, 409: { description: "Ya no está pendiente" } } },
    },
    "/api/solicitudes/{id}/estado": {
      patch: {
        tags: ["Solicitudes"],
        summary: "Avanzar el estado (asignada → en_camino → recogida)",
        security: seguro,
        parameters: [idParam],
        requestBody: { required: true, content: json({ type: "object", properties: { estado: { type: "string", example: "en_camino" } } }) },
        responses: { 200: { description: "Estado actualizado" }, 409: { description: "Transición no permitida" } },
      },
    },
    "/api/pesajes": {
      get: { tags: ["Pesajes"], summary: "Listar pesajes", security: seguro, responses: { 200: { description: "Lista de pesajes", content: json({ type: "array", items: ref("Pesaje") }) } } },
      post: {
        tags: ["Pesajes"],
        summary: "Registrar un pesaje (inmodificable) y liquidar",
        security: seguro,
        requestBody: { required: true, content: json(ref("NuevoPesaje")) },
        responses: { 201: { description: "Pesaje registrado", content: json(ref("Pesaje")) }, 409: { description: "Estado inválido" } },
      },
    },
    "/api/materiales": {
      get: { tags: ["Materiales"], summary: "Catálogo de materiales y precios", security: seguro, responses: { 200: { description: "Materiales", content: json({ type: "array", items: ref("Material") }) } } },
    },
    "/api/impacto": {
      get: { tags: ["Impacto"], summary: "Indicadores de impacto ambiental y social", security: seguro, responses: { 200: { description: "Indicadores", content: json(ref("Impacto")) } } },
    },
  },
};
