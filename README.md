# API REST - Plataforma de Eventos e Inscripciones

Pre-entrega 5 del curso Programación Backend II (CoderHouse).

API REST construida con Express y MongoDB para publicar eventos y, en las próximas etapas, gestionar inscripciones.

Sobre la base de las entregas anteriores, esta etapa incorpora la **autenticación con JWT y cookies**: login con contraseña verificada con **bcrypt**, generación de un **JWT** guardado en una cookie `httpOnly`, la ruta protegida `GET /api/sessions/current` y el logout.

El registro, el login y la ruta `current` pasan por estrategias de Passport.

En esta etapa se agrega la **autorización por roles**: un middleware de autenticación (`auth`) y otro de autorización (`authorize`) protegen la creación y modificación de eventos y una ruta administrativa de usuarios, diferenciando `401` (sin sesión) de `403` (sin permisos).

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

- `tests/sessions.test.js`: registro, login, `current` y logout, incluidos los casos de error.
- `tests/authorization.test.js`: los casos de roles de la consigna (user → 403, organizer → 201, ruta de admin con organizer → 403 y con admin → 200, sin cookie → 401, evento ajeno → 403, evento inexistente → 404).

Los usuarios `organizer` y `admin` de los tests se crean registrándolos y cambiando el rol directo en la base en memoria, porque el registro público siempre crea `user`.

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
│   ├── sessions.router.js
│   └── users.router.js             ruta administrativa, solo admin
├── controllers/
│   ├── health.controller.js
│   ├── events.controller.js
│   ├── sessions.controller.js
│   └── users.controller.js
├── services/
│   ├── events.service.js
│   ├── sessions.service.js         lógica del registro y el login
│   └── users.service.js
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
│   ├── auth.middleware.js          valida el JWT de la cookie → 401 si no hay sesión
│   ├── authorize.middleware.js     recibe los roles permitidos → 403 si el rol no coincide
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

- **Errores de negocio:** el service los lanza con su código HTTP (`400`, `401`, `403`, `404` o `409`). Los controllers no los capturan: Express 5 los deriva a `errorHandler`, que responde con ese código.
- **Datos inválidos** (`ValidationError` de Mongoose, por ejemplo un evento sin campos obligatorios): `errorHandler` responde `400` "Datos inválidos".
- **Id con formato inválido** (`CastError`): `errorHandler` responde `400` "Id inválido".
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

## Roles y autorización

| Rol         | Descripción                                          |
| ----------- | ---------------------------------------------------- |
| `user`      | Rol por defecto de todo usuario registrado           |
| `organizer` | Crea eventos y modifica o cancela los suyos          |
| `admin`     | Modifica cualquier evento y ve todos los usuarios    |

El registro público no permite elegir el rol: si `role` viene en el body se ignora y el usuario se crea como `user`. Los roles `organizer` y `admin` se asignan directamente en la base.

### Matriz de permisos

| Acción                              | user | organizer | admin |
| ----------------------------------- | :--: | :-------: | :---: |
| Consultar eventos publicados        |  ✅  |    ✅     |  ✅   |
| Crear eventos                       |  ❌  |    ✅     |  ✅   |
| Modificar/cancelar eventos propios  |  ❌  |    ✅     |  ✅   |
| Modificar cualquier evento          |  ❌  |    ❌     |  ✅   |
| Ver todos los usuarios              |  ❌  |    ❌     |  ✅   |

Cancelar un evento es modificarlo con `{ "status": "cancelled" }`.

### Middlewares

- `auth` (`auth.middleware.js`): usa la estrategia `current` de Passport para leer el JWT de la cookie, validarlo y dejar el usuario en `req.user`. Si no hay sesión válida responde `401`.
- `authorize(...roles)` (`authorize.middleware.js`): recibe los roles permitidos para la ruta y los compara con `req.user.role`. Si no coincide responde `403`.

Se aplican en ese orden en cada ruta, por ejemplo:

```js
router.post("/", auth, authorize("organizer", "admin"), createEvent);
```

La propiedad del evento se valida en el service de eventos: un `organizer` solo puede modificar los eventos donde figura como `organizer`; un `admin` puede modificar cualquiera.

### 401 y 403

- **401 No autenticado:** no hay cookie, o el token es inválido o expiró. El servidor no sabe quién hace el pedido.

```json
{ "status": "error", "message": "No autenticado" }
```

- **403 Sin permisos:** el usuario está logueado, pero su rol no alcanza para esa acción, o el evento no es suyo.

```json
{ "status": "error", "message": "No tenés permisos para realizar esta acción" }
```

### Rutas protegidas

| Método | Ruta                    | Acceso                                     |
| ------ | ----------------------- | ------------------------------------------ |
| GET    | `/api/sessions/current` | Cualquier usuario autenticado              |
| POST   | `/api/events`           | `organizer` y `admin`                      |
| PUT    | `/api/events/:id`       | `organizer` (solo propios) y `admin`       |
| GET    | `/api/users`            | Solo `admin`                               |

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
| GET    | `/api/events`            | Lista los eventos publicados         |
| POST   | `/api/events`            | Crea un evento (organizer, admin)    |
| PUT    | `/api/events/:id`        | Modifica un evento                   |
| GET    | `/api/users`             | Lista los usuarios (admin)           |
| POST   | `/api/sessions/register` | Registra un usuario nuevo            |
| POST   | `/api/sessions/login`    | Inicia sesión y setea la cookie      |
| GET    | `/api/sessions/current`  | Devuelve el usuario autenticado      |
| POST   | `/api/sessions/logout`   | Cierra la sesión borrando la cookie  |

### GET /api/health

```json
{ "status": "ok", "message": "Servidor activo" }
```

### GET /api/events

Pública. Devuelve solo los eventos con `status: "published"`, con el nombre y el email del organizador.

```json
{ "status": "success", "payload": [] }
```

### POST /api/events

Requiere `auth` + `authorize("organizer", "admin")`. El `organizer` del evento se toma del usuario logueado, no del body.

**Request**

```json
{
  "title": "Congreso Tech 2026",
  "description": "Charlas de tecnología",
  "category": "conferencia",
  "location": "Rosario",
  "date": "2027-03-10",
  "capacity": 100,
  "price": 0
}
```

**Respuestas**

`201` creado:

```json
{ "status": "success", "payload": { "_id": "6690...", "title": "Congreso Tech 2026", "organizer": "665f2a...", "status": "draft" } }
```

`400` faltan campos obligatorios · `401` sin sesión · `403` con rol `user`.

### PUT /api/events/:id

Requiere `auth` + `authorize("organizer", "admin")`. Modifica los campos enviados; el `organizer` no se puede cambiar.

**Respuestas**

`200` modificado · `400` datos o id inválidos · `401` sin sesión · `403` rol `user` u `organizer` con un evento ajeno · `404` evento inexistente.

### GET /api/users

Requiere `auth` + `authorize("admin")`. Lista los usuarios sin la contraseña.

`200` con admin · `401` sin sesión · `403` con `user` u `organizer`.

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

Roles (cambiar el `role` del usuario en Atlas y volver a hacer login, porque el rol viaja en el token):

8. `POST /api/events` con rol `user`: `403`.
9. `POST /api/events` con rol `organizer`: `201`.
10. `GET /api/users` con rol `organizer`: `403`.
11. `GET /api/users` con rol `admin`: `200`.
12. Cualquier ruta privada sin cookie: `401`.
13. `PUT /api/events/:id` de un evento ajeno con `organizer`: `403`.

## Archivos privados

`.env`, `node_modules` y cualquier credencial no se suben al repositorio (están en `.gitignore`). `.env.example` tiene solo valores de ejemplo y `.env.test` solo valores de prueba para correr los tests.
