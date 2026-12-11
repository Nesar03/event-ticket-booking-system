import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { bookTickets, cancelBooking, getUserBookings } from '../services/booking.service.js';

export const bookEventHandler = asyncHandler(async (req, res) => {
  const result = await bookTickets({
    userId: req.user._id,
    eventId: req.params.id,
    tickets: req.body.tickets,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Tickets booked successfully',
    data: result,
  });
});

export const getMyBookingsHandler = asyncHandler(async (req, res) => {
  const bookings = await getUserBookings(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Bookings retrieved successfully',
    data: { bookings },
  });
});

export const cancelBookingHandler = asyncHandler(async (req, res) => {
  const result = await cancelBooking({
    userId: req.user._id,
    bookingId: req.params.id,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Booking cancelled and seats restored',
    data: result,
  });
});
