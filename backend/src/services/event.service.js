import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, inrToPaise, paiseToInr } from '../utils/currency.js';

export function serializeEvent(eventDoc) {
  return {
    id: eventDoc._id.toString(),
    eventCode: eventDoc.eventCode,
    name: eventDoc.name,
    venue: eventDoc.venue,
    category: eventDoc.category,
    dateTime: eventDoc.dateTime,
    ticketPrice: paiseToInr(eventDoc.ticketPrice),
    seatsAvailable: eventDoc.seatsAvailable,
    createdAt: eventDoc.createdAt,
    updatedAt: eventDoc.updatedAt,
  };
}

function parseDateBound(rawValue, isEndOfDay = false) {
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(rawValue);
  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid date format: ${rawValue}`, 400);
  }
  if (isDateOnly && isEndOfDay) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
}

export async function createEvent(payload) {
  const normalizedCode = payload.eventCode.trim().toUpperCase();
  const existing = await Event.findOne({ eventCode: normalizedCode });
  if (existing) {
    throw new AppError(`Event code "${normalizedCode}" already exists`, 409);
  }

  const event = await Event.create({
    eventCode: normalizedCode,
    name: payload.name,
    venue: payload.venue,
    category: payload.category,
    dateTime: payload.dateTime,
    ticketPrice: inrToPaise(payload.ticketPrice),
    seatsAvailable: payload.seatsAvailable,
  });

  return serializeEvent(event);
}

export async function listUpcomingEvents({ includePast = false, isAdmin = false } = {}) {
  const filter = isAdmin && includePast ? {} : { dateTime: { $gt: new Date() } };
  const events = await Event.find(filter).sort({ dateTime: 1 });
  return events.map(serializeEvent);
}

export async function searchEvents(filters, { isAdmin = false } = {}) {
  const now = new Date();
  const query = {};
  const includeAllDates = isAdmin && filters.includePast === 'true';

  const dateFilter = includeAllDates ? {} : { $gt: now };

  let startBound = null;
  let endBound = null;

  if (filters.startDate) {
    startBound = parseDateBound(filters.startDate, false);
    if (includeAllDates || startBound > now) {
      delete dateFilter.$gt;
      dateFilter.$gte = startBound;
    }
  }

  if (filters.endDate) {
    endBound = parseDateBound(filters.endDate, true);
    dateFilter.$lte = endBound;
  }

  if (startBound && endBound && startBound > endBound) {
    throw new AppError('startDate cannot be after endDate', 400);
  }

  if (Object.keys(dateFilter).length > 0) {
    query.dateTime = dateFilter;
  }

  if (filters.name) {
    query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
  }

  if (filters.venue) {
    query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
  }

  if (filters.category) {
    query.category = { $regex: `^${escapeRegex(filters.category)}$`, $options: 'i' };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.ticketPrice = {};
    if (filters.minPrice !== undefined) {
      query.ticketPrice.$gte = inrToPaise(filters.minPrice, { allowZero: true });
    }
    if (filters.maxPrice !== undefined) {
      query.ticketPrice.$lte = inrToPaise(filters.maxPrice, { allowZero: true });
    }
  }

  const events = await Event.find(query).sort({ dateTime: 1 });
  return events.map(serializeEvent);
}

export async function getEventById(id) {
  const event = await Event.findById(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return serializeEvent(event);
}

export async function updateEvent(id, payload) {
  const event = await Event.findById(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (payload.eventCode !== undefined) {
    const normalizedCode = payload.eventCode.trim().toUpperCase();
    const conflict = await Event.findOne({ eventCode: normalizedCode, _id: { $ne: id } });
    if (conflict) {
      throw new AppError(`Event code "${normalizedCode}" already exists`, 409);
    }
    event.eventCode = normalizedCode;
  }

  if (payload.name !== undefined) event.name = payload.name;
  if (payload.venue !== undefined) event.venue = payload.venue;
  if (payload.category !== undefined) event.category = payload.category;
  if (payload.dateTime !== undefined) event.dateTime = payload.dateTime;
  if (payload.ticketPrice !== undefined) event.ticketPrice = inrToPaise(payload.ticketPrice);
  if (payload.seatsAvailable !== undefined) event.seatsAvailable = payload.seatsAvailable;

  await event.save();
  return serializeEvent(event);
}

export async function deleteEvent(id) {
  const hasConfirmedBookings = await Booking.exists({ eventId: id, status: 'CONFIRMED' });
  if (hasConfirmedBookings) {
    throw new AppError('Cannot delete an event that has confirmed bookings', 409);
  }

  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Event not found', 404);
  }
  return serializeEvent(deleted);
}

export async function addSeatsToEvent(id, seats) {
  const updated = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError('Event not found', 404);
  }

  return serializeEvent(updated);
}
