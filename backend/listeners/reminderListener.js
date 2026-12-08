const appointmentEvents = require('../events/appointmentEvents');

// Simulate an asynchronous 2-second SMS reminder without blocking HTTP responses
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate =
      date instanceof Date ? date.toISOString().split('T')[0] : String(date);

    console.log(
      `[REMINDER] start ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${formattedDate} | slot=${timeSlot}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done ${new Date().toISOString()} | appointmentNo=${appointmentNo} | SMS reminder dispatched`
    );
  } catch (err) {
    // Catch and log errors so background listener failures never crash the server
    console.error(
      `[REMINDER] error ${new Date().toISOString()} | ${err.message}`
    );
  }
});

module.exports = appointmentEvents;
