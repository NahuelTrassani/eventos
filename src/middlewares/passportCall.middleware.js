import passport from "passport";

export const passportCall = (strategy, status, message) => (req, res, next) => {
  passport.authenticate(strategy, { session: false }, (err, user) => {
    if (err) return next(err);
    if (!user) return res.status(status).json({ status: "error", message });
    req.user = user;
    next();
  })(req, res, next);
};
