import { test, before, after } from "node:test";
import assert from "node:assert";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";

const evento = {
  title: "Congreso Tech 2026",
  description: "Charlas de tecnología",
  category: "conferencia",
  location: "Rosario",
  date: "2027-03-10",
  capacity: 100,
  price: 0,
};

const cookies = {};
let mongo;
let eventoId;

const crearUsuario = async (role, email) => {
  await request(app)
    .post("/api/sessions/register")
    .send({ first_name: "Test", last_name: "Usuario", email, password: "Secreta123" });
  await mongoose.connection.collection("users").updateOne({ email }, { $set: { role } });
  const res = await request(app)
    .post("/api/sessions/login")
    .send({ email, password: "Secreta123" });
  return res.headers["set-cookie"][0];
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  cookies.user = await crearUsuario("user", "user@mail.com");
  cookies.organizer = await crearUsuario("organizer", "organizer@mail.com");
  cookies.otro = await crearUsuario("organizer", "otro@mail.com");
  cookies.admin = await crearUsuario("admin", "admin@mail.com");
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("POST /api/events sin cookie responde 401", async () => {
  const res = await request(app).post("/api/events").send(evento);
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "No autenticado");
});

test("POST /api/events con rol user responde 403", async () => {
  const res = await request(app).post("/api/events").set("Cookie", cookies.user).send(evento);
  assert.strictEqual(res.status, 403);
  assert.strictEqual(res.body.message, "No tenés permisos para realizar esta acción");
});

test("POST /api/events con rol organizer responde 201", async () => {
  const res = await request(app)
    .post("/api/events")
    .set("Cookie", cookies.organizer)
    .send(evento);
  assert.strictEqual(res.status, 201);
  assert.ok(res.body.payload.organizer);
  eventoId = res.body.payload._id;
});

test("POST /api/events con datos faltantes responde 400", async () => {
  const res = await request(app).post("/api/events").set("Cookie", cookies.organizer).send({});
  assert.strictEqual(res.status, 400);
});

test("PUT de un evento propio responde 200", async () => {
  const res = await request(app)
    .put(`/api/events/${eventoId}`)
    .set("Cookie", cookies.organizer)
    .send({ status: "published" });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.payload.status, "published");
});

test("PUT de un evento ajeno con organizer responde 403", async () => {
  const res = await request(app)
    .put(`/api/events/${eventoId}`)
    .set("Cookie", cookies.otro)
    .send({ title: "Cambiado" });
  assert.strictEqual(res.status, 403);
});

test("PUT de cualquier evento con admin responde 200", async () => {
  const res = await request(app)
    .put(`/api/events/${eventoId}`)
    .set("Cookie", cookies.admin)
    .send({ title: "Cambiado por admin" });
  assert.strictEqual(res.status, 200);
});

test("PUT de un evento inexistente responde 404", async () => {
  const res = await request(app)
    .put(`/api/events/${new mongoose.Types.ObjectId()}`)
    .set("Cookie", cookies.admin)
    .send({ title: "X" });
  assert.strictEqual(res.status, 404);
});

test("GET /api/events devuelve solo los publicados", async () => {
  await request(app).post("/api/events").set("Cookie", cookies.organizer).send(evento);
  const res = await request(app).get("/api/events");
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.payload.every((e) => e.status === "published"));
});

test("GET /api/users con organizer responde 403", async () => {
  const res = await request(app).get("/api/users").set("Cookie", cookies.organizer);
  assert.strictEqual(res.status, 403);
});

test("GET /api/users con admin responde 200 sin passwords", async () => {
  const res = await request(app).get("/api/users").set("Cookie", cookies.admin);
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.payload.every((u) => u.password === undefined));
});
