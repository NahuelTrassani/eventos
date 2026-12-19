import Event from "../models/Event.js";

class EventDao {
  static async getAllEvents(filter = {}) {
    const events = await Event.find(filter).populate("organizer", "first_name last_name email");
    return events;
  }

  static async getEventById(id) {
    const event = await Event.findById(id);
    return event;
  }

  static async createEvent(event) {
    const newEvent = await Event.create(event);
    return newEvent;
  }

  static async updateEvent(id, data) {
    const event = await Event.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    return event;
  }
}

export default EventDao;
