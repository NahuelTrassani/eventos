import { Router } from "express";
import { getAllEvents, createEvent, updateEvent } from "../controllers/events.controller.js";
import { authorize } from "../middlewares/authorize.middleware.js";
import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", getAllEvents);
router.post("/", auth, authorize("organizer", "admin"), createEvent);
router.put("/:id", auth, authorize("organizer", "admin"), updateEvent);

export default router;
