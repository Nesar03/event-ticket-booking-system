import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getEventById,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/event.service.js';

export const createEventHandler = asyncHandler(async (req, res) => {
  const event = await createEvent(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Event created successfully',
    data: { event },
  });
});

export const listEventsHandler = asyncHandler(async (req, res) => {
  const includePast = req.query.includePast === 'true';
  const isAdmin = req.user?.role === 'ADMIN';
  const events = await listUpcomingEvents({ includePast, isAdmin });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Events retrieved successfully',
    data: { events },
  });
});

export const searchEventsHandler = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN';
  const events = await searchEvents(req.query, { isAdmin });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Events filtered successfully',
    data: { events },
  });
});

export const getEventHandler = asyncHandler(async (req, res) => {
  const event = await getEventById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event retrieved successfully',
    data: { event },
  });
});

export const updateEventHandler = asyncHandler(async (req, res) => {
  const event = await updateEvent(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event updated successfully',
    data: { event },
  });
});

export const deleteEventHandler = asyncHandler(async (req, res) => {
  const event = await deleteEvent(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event deleted successfully',
    data: { event },
  });
});

export const addSeatsHandler = asyncHandler(async (req, res) => {
  const event = await addSeatsToEvent(req.params.id, req.body.seats);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Seats added successfully',
    data: { event },
  });
});
