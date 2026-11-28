import * as eventsService from "../services/events.service.js";

export const getAllEvents = async (req, res) => {
  const resultado = await eventsService.getAllEvents();
  res.status(200).json({ status: "success", payload: resultado });
};
