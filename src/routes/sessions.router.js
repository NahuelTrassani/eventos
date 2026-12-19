import { Router } from "express";
import {
  register,
  login,
  current,
  logout,
} from "../controllers/sessions.controller.js";
import { passportCall } from "../middlewares/passportCall.middleware.js";
import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

//rutas a los endpoints con estrategias de passport
router.post(
  "/register",
  passportCall("register", 400, "Faltan campos obligatorios"),
  register,
);

router.post(
  "/login",
  passportCall("login", 401, "Credenciales inválidas"),
  login,
);

router.get("/current", auth, current);

router.post("/logout", logout);

export default router;
