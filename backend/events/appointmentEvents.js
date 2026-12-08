const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Export a single shared instance across the entire Express process
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
