import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import { AppError } from '../utils/AppError.js';
import { paiseToInr } from '../utils/currency.js';
import { serializeEvent } from './event.service.js';

export function serializeBooking(bookingDoc, populatedEvent = null) {
  const eventObj =
    populatedEvent && populatedEvent._id
      ? serializeEvent(populatedEvent)
      : bookingDoc.eventId && bookingDoc.eventId._id
        ? serializeEvent(bookingDoc.eventId)
        : null;

  const eventId =
    bookingDoc.eventId && bookingDoc.eventId._id
      ? bookingDoc.eventId._id.toString()
      : bookingDoc.eventId.toString();

  const serialized = {
    id: bookingDoc._id.toString(),
    userId: bookingDoc.userId.toString(),
    eventId,
    tickets: bookingDoc.tickets,
    unitPriceAtBooking: paiseToInr(bookingDoc.unitPriceAtBooking),
    totalPrice: paiseToInr(bookingDoc.totalPrice),
    bookedAt: bookingDoc.bookedAt,
    status: bookingDoc.status,
  };

  if (eventObj) {
    serialized.event = eventObj;
  }

  return serialized;
}

async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function bookTickets({ userId, eventId, tickets }) {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('Tickets must be a positive whole number', 400);
  }

  return runInTransaction(async (session) => {
    const existingEvent = await Event.findById(eventId).session(session);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    const now = new Date();
    if (existingEvent.dateTime <= now) {
      throw new AppError('Cannot book tickets for an event that has already started', 400);
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true, session }
    );

    if (!updatedEvent) {
      throw new AppError(
        `Insufficient seats available. Only ${existingEvent.seatsAvailable} seat(s) remaining`,
        409
      );
    }

    const unitPriceAtBooking = updatedEvent.ticketPrice;
    const totalPrice = unitPriceAtBooking * tickets;

    const [createdBooking] = await Booking.create(
      [
        {
          userId,
          eventId,
          tickets,
          unitPriceAtBooking,
          totalPrice,
          bookedAt: now,
          status: 'CONFIRMED',
        },
      ],
      { session }
    );

    return {
      booking: serializeBooking(createdBooking, updatedEvent),
      event: serializeEvent(updatedEvent),
    };
  });
}

export async function getUserBookings(userId) {
  const bookings = await Booking.find({ userId })
    .populate('eventId')
    .sort({ bookedAt: -1 });

  return bookings.map((booking) => serializeBooking(booking));
}

export async function cancelBooking({ userId, bookingId }) {
  return runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.userId.toString() !== userId.toString()) {
      throw new AppError('You are not authorized to cancel this booking', 403);
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError('This booking has already been cancelled', 409);
    }

    const event = await Event.findById(booking.eventId).session(session);
    if (!event) {
      throw new AppError('Associated event not found', 404);
    }

    const now = new Date();
    if (event.dateTime <= now) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    const cancelledBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        userId,
        status: 'CONFIRMED',
      },
      { $set: { status: 'CANCELLED' } },
      { new: true, session }
    );

    if (!cancelledBooking) {
      throw new AppError('This booking has already been cancelled', 409);
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      booking.eventId,
      { $inc: { seatsAvailable: booking.tickets } },
      { new: true, session }
    );

    return {
      booking: serializeBooking(cancelledBooking, updatedEvent),
      event: serializeEvent(updatedEvent),
    };
  });
}
