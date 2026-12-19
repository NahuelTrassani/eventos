import { MongoMemoryServer } from "mongodb-memory-server";
import assert from "node:assert";
import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import { test, before, after } from "node:test";

const user = {
  first_name: "Test",
  last_name: "Usuario",
  email: `test${Date.now()}@mail.com`,
  password: "Secreta123",
};

let cookie;
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("register crea el usuario sin devolver password", async () => {
  const res = await request(app).post("/api/sessions/register").send(user);
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.payload.password, undefined);
});

test("register sin campos responde 400", async () => {
  const res = await request(app)
    .post("/api/sessions/register")
    .send({ first_name: "Test" });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.message, "Faltan campos obligatorios");
});

test("login sin campos responde 401", async () => {
  const res = await request(app).post("/api/sessions/login").send({});
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "Credenciales inválidas");
});

test("register con email repetido responde 409", async () => {
  const res = await request(app).post("/api/sessions/register").send(user);
  assert.strictEqual(res.status, 409);
});

test("login con email inexistente responde 401", async () => {
  const res = await request(app)
    .post("/api/sessions/login")
    .send({ email: "noexiste@mail.com", password: "Secreta123" });
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "Credenciales inválidas");
});

test("login con contraseña incorrecta responde 401", async () => {
  const res = await request(app)
    .post("/api/sessions/login")
    .send({ email: user.email, password: "incorrecta" });
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "Credenciales inválidas");
});

test("login correcto setea la cookie currentUser", async () => {
  const res = await request(app)
    .post("/api/sessions/login")
    .send({ email: user.email, password: user.password });
  assert.strictEqual(res.status, 200);
  cookie = res.headers["set-cookie"][0];
  assert.ok(cookie.startsWith("currentUser="));
  assert.ok(cookie.includes("HttpOnly"));
});

test("current con cookie devuelve el usuario", async () => {
  const res = await request(app)
    .get("/api/sessions/current")
    .set("Cookie", cookie);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.payload.email, user.email);
  assert.strictEqual(res.body.payload.password, undefined);
});

test("current sin cookie responde 401", async () => {
  const res = await request(app).get("/api/sessions/current");
  assert.strictEqual(res.status, 401);
});

test("current con token manipulado responde 401", async () => {
  const res = await request(app)
    .get("/api/sessions/current")
    .set("Cookie", "currentUser=token.manipulado.123");
  assert.strictEqual(res.status, 401);
});

test("logout borra la cookie", async () => {
  const res = await request(app)
    .post("/api/sessions/logout")
    .set("Cookie", cookie);
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers["set-cookie"][0].startsWith("currentUser=;"));
});

test("current después del logout responde 401", async () => {
  const res = await request(app).get("/api/sessions/current");
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "No autenticado");
});
