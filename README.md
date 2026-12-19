# API REST - Plataforma de Eventos e Inscripciones

Pre-entrega 4 del curso Programación Backend II (CoderHouse).

API REST construida con Express y MongoDB para publicar eventos y, en las próximas etapas, gestionar inscripciones.

Sobre la base de las entregas anteriores, esta etapa incorpora la **autenticación con JWT y cookies**: login con contraseña verificada con **bcrypt**, generación de un **JWT** guardado en una cookie `httpOnly`, la ruta protegida `GET /api/sessions/current` y el logout.

En esta etapa el registro, el login y la ruta `current` pasan por estrategias de Passport. Las rutas y las respuestas son las mismas que en la entrega anterior.

El registro y el login recorren todas las capas: router, controller, service, repository y DAO. El hash, la firma del token y la llamada a Passport viven en helpers y middlewares reutilizables. Los errores de toda la API se responden en JSON con un mismo formato, mediante middlewares globales.

## Temática

Plataforma general de eventos: recitales, conferencias, talleres y otras actividades, organizadas por categoría.

## Tecnologías

- Node.js con módulos ESM
- Express 5
- MongoDB Atlas y Mongoose
- bcrypt
- jsonwebtoken
- cookie-parser
- passport, passport-local y passport-jwt
- dotenv
- pnpm
- node:test y supertest

## Instalación

```bash
git clone https://github.com/NahuelTrassani/eventos.git
cd eventos
pnpm install
```

## Configuración

Crear un archivo `.env` en la raíz a partir de `.env.example`:

```
PORT=3000
NODE_ENV=development
MONGO_URL=mongodb+srv://[USUARIO]:[CONTRASENA]@[CLUSTER].mongodb.net/[BASE]?appName=[APP]
JWT_SECRET=[CLAVE_SECRETA]
JWT_EXPIRES_IN=1h
```

| Variable         | Descripción                                                    |
| ---------------- | -------------------------------------------------------------- |
| `PORT`           | Puerto en el que escucha el servidor                           |
| `NODE_ENV`       | Entorno de ejecución. En `production` la cookie es `secure`    |
| `MONGO_URL`      | Cadena de conexión a MongoDB Atlas                             |
| `JWT_SECRET`     | Clave con la que se firman y verifican los tokens              |
| `JWT_EXPIRES_IN` | Duración del token, por ejemplo `1h`                           |

Si falta alguna variable, la aplicación informa cuál es y no arranca.

## Ejecución

```bash
pnpm dev     # desarrollo, se reinicia al guardar cambios
pnpm start   # ejecución normal
```

El servidor primero se conecta a la base y después empieza a escuchar. Si la conexión falla, el proceso termina con el error.

## Tests

```bash
pnpm test
```

No hace falta `.env` ni levantar el servidor. El script carga las variables de `.env.test` (valores de prueba, sin secretos) y los tests levantan su propia MongoDB en memoria con `mongodb-memory-server`, que se borra al terminar. La primera vez descarga el binario de MongoDB, así que tarda un poco más.

Los tests de `tests/sessions.test.js` recorren el flujo de registro, login, `current` y logout, incluidos los casos de error.

## Estructura

```
src/
├── app.js                          configura Express, monta rutas y middlewares
├── server.js                       conecta la base y levanta el servidor
├── config/
│   ├── env.config.js               lee y valida las variables de entorno
│   ├── db.config.js                conexión a MongoDB
│   └── passport.config.js          estrategias register, login y current
├── routes/
│   ├── health.router.js
│   ├── events.router.js
│   └── sessions.router.js
├── controllers/
│   ├── health.controller.js
│   ├── events.controller.js
│   └── sessions.controller.js
├── services/
│   ├── events.service.js
│   └── sessions.service.js         lógica del registro y el login
├── repositories/
│   ├── events.repository.js
│   └── users.repository.js
├── dao/
│   ├── events.dao.js
│   └── users.dao.js
├── models/
│   ├── User.js
│   └── Event.js
├── middlewares/
│   ├── passportCall.middleware.js  ejecuta una estrategia y responde el error en JSON
│   ├── notFound.middleware.js      responde 404 a rutas inexistentes
│   └── errorHandler.middleware.js  responde los errores de toda la API
└── utils/
    ├── hash.js                     hash y comparación de contraseñas con bcrypt
    └── jwt.js                      firma y verificación de tokens
```

## Arquitectura en capas

```
Router → Controller → Service → Repository → DAO → Model → MongoDB
```

| Capa       | Responsabilidad                                 |
| ---------- | ----------------------------------------------- |
| Router     | Asocia cada ruta con su controller              |
| Controller | Recibe el pedido y arma la respuesta HTTP       |
| Service    | Concentra la lógica de negocio                  |
| Repository | Intermedia entre el service y el acceso a datos |
| DAO        | Ejecuta las operaciones sobre la base           |
| Model      | Define la estructura de los documentos          |

`health` usa solo router y controller, porque no accede a datos. El registro y el login de `sessions` usan el repository y el DAO de usuarios.

## Manejo de errores

Todas las respuestas de error tienen el mismo formato:

```json
{ "status": "error", "message": "..." }
```

- **Errores de negocio:** el service los lanza con su código HTTP (`400`, `401` o `409`). Los controllers no los capturan: Express 5 los deriva a `errorHandler`, que responde con ese código.
- **Email duplicado a nivel base** (código `11000` de MongoDB): `errorHandler` responde `409`.
- **Autenticación:** si una estrategia rechaza el pedido, `passportCall` responde `400` en el registro y `401` en el login y en `current`.
- **Rutas inexistentes:** `notFound` responde `404`.
- **Errores no controlados**, como un body con JSON mal formado: `errorHandler` responde con su código, o con `500` si es un error interno, sin exponer el detalle.

Los dos middlewares se montan en `app.js` después de las rutas.

## Autenticación con Passport

Passport se inicializa en `app.js` y las estrategias están en `src/config/passport.config.js`.

- `register` (passport-local): valida los datos, controla que el email no exista, hashea la contraseña y crea el usuario con rol `user`.
- `login` (passport-local): busca el usuario por email y compara la contraseña con bcrypt.
- `current` (passport-jwt): lee el token de la cookie `currentUser`, lo verifica y deja los datos en `req.user`.

Las rutas llaman a las estrategias con `passportCall`, que usa `passport.authenticate` sin sesión y devuelve los errores en el mismo formato JSON que el resto de la API.

El JWT y la cookie los genera el controller de login, no Passport. El logout solo borra la cookie.

Para sumar Google o GitHub más adelante alcanza con agregar otra estrategia en `passport.config.js`, sin cambiar `app.js`.

## Entidades

### User

| Campo        | Tipo   | Reglas                                            |
| ------------ | ------ | ------------------------------------------------- |
| `first_name` | String | Obligatorio                                       |
| `last_name`  | String | Obligatorio                                       |
| `email`      | String | Obligatorio, único, se guarda en minúsculas       |
| `password`   | String | Obligatorio, se guarda hasheado con bcrypt        |
| `role`       | String | `user`, `organizer` o `admin`. Por defecto `user` |

### Event

| Campo         | Tipo     | Reglas                                                              |
| ------------- | -------- | ------------------------------------------------------------------- |
| `title`       | String   | Obligatorio                                                         |
| `description` | String   | Obligatorio                                                         |
| `category`    | String   | Obligatorio, se guarda en minúsculas                                |
| `location`    | String   | Obligatorio                                                         |
| `date`        | Date     | Obligatorio                                                         |
| `capacity`    | Number   | Obligatorio, mínimo 1                                               |
| `price`       | Number   | Obligatorio, mínimo 0                                               |
| `status`      | String   | `draft`, `published`, `cancelled` o `finished`. Por defecto `draft` |
| `organizer`   | ObjectId | Obligatorio, referencia a `User`                                    |

Las dos entidades registran `createdAt` y `updatedAt`.

## Rutas disponibles

| Método | Ruta                     | Descripción                          |
| ------ | ------------------------ | ------------------------------------ |
| GET    | `/api/health`            | Indica que el servidor está activo   |
| GET    | `/api/events`            | Lista los eventos con su organizador |
| POST   | `/api/sessions/register` | Registra un usuario nuevo            |
| POST   | `/api/sessions/login`    | Inicia sesión y setea la cookie      |
| GET    | `/api/sessions/current`  | Devuelve el usuario autenticado      |
| POST   | `/api/sessions/logout`   | Cierra la sesión borrando la cookie  |

### GET /api/health

```json
{ "status": "ok", "message": "Servidor activo" }
```

### GET /api/events

```json
{ "status": "success", "payload": [] }
```

### POST /api/sessions/register

Campos que espera en el body, en formato JSON:

| Campo        | Reglas                            |
| ------------ | --------------------------------- |
| `first_name` | Obligatorio                       |
| `last_name`  | Obligatorio                       |
| `email`      | Obligatorio, con formato de email |
| `password`   | Obligatorio, mínimo 6 caracteres  |

Qué hace el registro:

- Normaliza el email: le quita los espacios y lo pasa a minúsculas.
- Rechaza el registro si el email ya existe.
- Guarda la contraseña hasheada con bcrypt, nunca en texto plano.
- Ignora el campo `role` si viene en el body: todo usuario nuevo se crea como `user`.
- Responde sin la contraseña.

**Request**

```json
{
  "first_name": "Ana",
  "last_name": "Pérez",
  "email": "Ana@Mail.com ",
  "password": "Secreta123"
}
```

**Respuestas**

`201` registro exitoso:

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a...",
    "first_name": "Ana",
    "last_name": "Pérez",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

`400` campos faltantes, email inválido o contraseña corta:

```json
{ "status": "error", "message": "Faltan campos obligatorios" }
```

`409` email ya registrado:

```json
{ "status": "error", "message": "El correo electrónico ya está registrado" }
```

### POST /api/sessions/login

Pasa por la estrategia `login`: busca el usuario por email y compara la contraseña con el hash guardado. Si algo no coincide, responde siempre el mismo mensaje, sin indicar qué falló.

Si las credenciales son correctas, genera un JWT con `{ id, email, role }`, firmado con `JWT_SECRET` y con la duración de `JWT_EXPIRES_IN`, y lo guarda en la cookie `currentUser`:

| Opción     | Valor                           |
| ---------- | ------------------------------- |
| `httpOnly` | `true`                          |
| `sameSite` | `lax`                           |
| `maxAge`   | `3600000` (1 hora)              |
| `secure`   | `true` solo en `production`     |

**Request**

```json
{ "email": "ana@mail.com", "password": "Secreta123" }
```

**Respuestas**

`200` login correcto, con la cookie `currentUser` en la respuesta:

```json
{ "status": "success", "message": "Login correcto" }
```

`401` credenciales incorrectas o faltantes:

```json
{ "status": "error", "message": "Credenciales inválidas" }
```

### GET /api/sessions/current

Protegida por la estrategia `current`, que lee la cookie `currentUser`, verifica el JWT y guarda sus datos en `req.user`.

**Respuestas**

`200` con la cookie válida:

```json
{
  "status": "success",
  "payload": { "id": "665f2a...", "email": "ana@mail.com", "role": "user" }
}
```

`401` sin cookie, o con el token inválido o expirado:

```json
{ "status": "error", "message": "No autenticado" }
```

### POST /api/sessions/logout

Borra la cookie `currentUser`.

`200`:

```json
{ "status": "success", "message": "Sesión cerrada" }
```

## Cómo probarlo

Con el servidor corriendo, usar Postman con el body en **raw → JSON**. Postman guarda la cookie del login y la envía sola en los pedidos siguientes; se puede ver o borrar desde **Cookies**.

Casos para verificar:

1. Registro exitoso → login → `/current` responde `200` → logout → `/current` responde `401`.
2. Login con un email inexistente: `401` "Credenciales inválidas".
3. Login con la contraseña incorrecta: `401` "Credenciales inválidas".
4. `/current` sin cookie: `401`.
5. `/current` con el token modificado o expirado: `401`.
6. Registro con un email ya registrado: `409`.
7. En MongoDB Atlas, el campo `password` del usuario empieza con `$2b$`, es decir, está hasheado.
