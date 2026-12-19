import { passportCall } from "./passportCall.middleware.js";

export const auth = passportCall("current", 401, "No autenticado");
