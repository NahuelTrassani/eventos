export const errorHandler = (err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({
      status: "error",
      message: "El correo electrónico ya está registrado",
    });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({
      status: "error",
      message: "Datos inválidos",
    });
  }
  if (err.name === "CastError") {
    return res.status(400).json({
      status: "error",
      message: "Id inválido",
    });
  }
  const status =err.statusCode || err.status || 500;
  const message = status === 500 ? "Error interno del servidor" : err.message;
  console.error(err);
  return res.status(status).json({ status: "error", message });
};
