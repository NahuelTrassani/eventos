import config from "../config/env.config.js";
import { generateToken } from "../utils/jwt.js";

export const register = async (req, res) => {
  res.status(201).json({ status: "success", payload: req.user });
};

export const login = async (req, res) => {
  const token = generateToken({
    id: req.user._id,
    email: req.user.email,
    role: req.user.role,
  });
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
