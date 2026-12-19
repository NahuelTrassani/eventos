import * as eventsService from "../services/events.service.js";

export const getAllEvents = async (req, res) => {
  const resultado = await eventsService.getAllEvents();
  res.status(200).json({ status: "success", payload: resultado });
};

export const createEvent = async (req, res) => {
  const newEvent = await eventsService.createEvent(req.body, req.user.id);
  res.status(201).json({ status: "success", payload: newEvent });
};

export const updateEvent = async (req, res) => {
  const event = await eventsService.updateEvent(req.params.id, req.body, req.user);
  res.status(200).json({ status: "success", payload: event });
};
