import * as sessionsService from "../services/sessions.service.js";
import config from "../config/env.config.js";

export const register = async (req, res) => {
  const userData = req.body;
  const newUser = await sessionsService.register(userData);
  res.status(201).json({ status: "success", payload: newUser });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const token = await sessionsService.login(email, password);
  res.cookie("currentUser", token, {
    httpOnly: true,
    secure: config.nodeEnv === "production",
    sameSite: "lax",
    maxAge: 3600000, // 1 hora en milisegundos
  });
  res.status(200).json({ status: "success", message: "Login correcto" });
};

export const current = async (req, res) => {
  const { id, email, role } = req.user;
  res.status(200).json({ status: "success", payload: { id, email, role } });
};

export const logout = async (req, res) => {
  res.clearCookie("currentUser");
  res.status(200).json({ status: "success", message: "Sesión cerrada" });
};
