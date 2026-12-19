import express from "express";
import healthRouter from "./routes/health.router.js";
import sessionsRouter from "./routes/sessions.router.js";
import eventsRouter from "./routes/events.router.js";
import usersRouter from "./routes/users.router.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import cookieParser from "cookie-parser";
import passport from "passport";
import "./config/passport.config.js";

//prende express
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

//rutas
app.use("/api/health", healthRouter);
app.use("/api/sessions", sessionsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/users", usersRouter);

//middlewares
app.use(notFound);
app.use(errorHandler);

//app a server.js
export default app;
