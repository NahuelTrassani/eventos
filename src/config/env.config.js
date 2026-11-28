import dotenv from "dotenv";
dotenv.config();

const config = {
  port: Number(process.env.PORT),
  nodeEnv: process.env.NODE_ENV,
  mongoUrl: process.env.MONGO_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
};

if (!config.port) {
  console.error("Falta PORT en el archivo .env");
  process.exit(1);
}

if (!config.nodeEnv) {
  console.error("Falta NODE_ENV en el archivo .env");
  process.exit(1);
}

if (!config.mongoUrl) {
  console.error("Falta MONGO_URL en el archivo .env");
  process.exit(1);
}

if (!config.jwtSecret) {
  console.error("Falta JWT_SECRET en el archivo .env");
  process.exit(1);
}

if (!config.jwtExpiresIn) {
  console.error("Falta JWT_EXPIRES_IN en el archivo .env");
  process.exit(1);
}

export default config;
