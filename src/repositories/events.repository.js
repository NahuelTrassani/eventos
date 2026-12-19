import EventDao from "../dao/events.dao.js";

class EventRepository {
  constructor(dao) {
    this.dao = dao;
  }

  async getAllEvents(filter) {
    return this.dao.getAllEvents(filter);
  }

  async getEventById(id) {
    return this.dao.getEventById(id);
  }

  async createEvent(event) {
    return this.dao.createEvent(event);
  }

  async updateEvent(id, data) {
    return this.dao.updateEvent(id, data);
  }
}

export default new EventRepository(EventDao);
