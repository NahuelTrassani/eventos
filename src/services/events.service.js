import eventRepository from "../repositories/events.repository.js";

export const getAllEvents = async () => {
  return eventRepository.getAllEvents({ status: "published" });
};

export const createEvent = async (eventData, organizerId) => {
  return eventRepository.createEvent({ ...eventData, organizer: organizerId });
};

export const updateEvent = async (id, data, user) => {
  const event = await eventRepository.getEventById(id);
  if (!event) {
    const err = new Error("Evento no encontrado");
    err.statusCode = 404;
    throw err;
  }

  if (user.role !== "admin" && event.organizer.toString() !== user.id) {
    const err = new Error("No tenés permisos para modificar este evento");
    err.statusCode = 403;
    throw err;
  }

  const { organizer, ...changes } = data;
  return eventRepository.updateEvent(id, changes);
};
