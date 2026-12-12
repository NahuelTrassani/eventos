import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import userRepository from "../repositories/users.repository.js";
import { isValidPassword } from "../utils/hash.js";
import { register } from "../services/sessions.service.js";
import config from "./env.config.js";

passport.use(
  "login",
  new LocalStrategy(
    { usernameField: "email" },
    async (email, password, done) => {
      const user = await userRepository.findByEmail(email.toLowerCase().trim());

      if (!user || !(await isValidPassword(password, user.password))) {
        const err = new Error("Credenciales inválidas");
        err.statusCode = 401;
        return done(err, false);
      }

      return done(null, user);
    },
  ),
);

passport.use(
  "register",
  new LocalStrategy(
    { usernameField: "email", passReqToCallback: true },
    async (req, email, password, done) => {
      try {
        const user = await register(req.body);
        return done(null, user);
      } catch (err) {
        return done(err, false);
      }
    },
  ),
);

const cookieExtractor = (req) => req.cookies.currentUser;
passport.use(
  "current",
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromExtractors([cookieExtractor]),
      secretOrKey: config.jwtSecret,
    },
    async (payload, done) => {
      return done(null, payload);
    },
  ),
);
