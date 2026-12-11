import { z } from 'zod';
import mongoose from 'mongoose';

const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid event ID format');

const priceSchema = z
  .number({ required_error: 'Ticket price is required', invalid_type_error: 'Ticket price must be a number' })
  .finite('Ticket price must be finite')
  .positive('Ticket price must be greater than zero')
  .refine(
    (val) => Math.abs(val * 100 - Math.round(val * 100)) <= 1e-6,
    'Ticket price cannot have more than 2 decimal places'
  );

const dateTimeSchema = z
  .union([z.string(), z.date()])
  .transform((val) => new Date(val))
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid event date and time');

export const eventIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const createEventSchema = {
  body: z.object({
    eventCode: z
      .string({ required_error: 'Event code is required' })
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(40, 'Event code cannot exceed 40 characters')
      .transform((val) => val.toUpperCase()),
    name: z
      .string({ required_error: 'Event name is required' })
      .trim()
      .min(2, 'Event name must be at least 2 characters')
      .max(150, 'Event name cannot exceed 150 characters'),
    venue: z
      .string({ required_error: 'Venue is required' })
      .trim()
      .min(2, 'Venue must be at least 2 characters')
      .max(150, 'Venue cannot exceed 150 characters'),
    category: z
      .string({ required_error: 'Category is required' })
      .trim()
      .min(2, 'Category must be at least 2 characters')
      .max(60, 'Category cannot exceed 60 characters'),
    dateTime: dateTimeSchema,
    ticketPrice: priceSchema,
    seatsAvailable: z
      .number({ required_error: 'Available seats is required', invalid_type_error: 'Available seats must be an integer' })
      .int('Available seats must be a whole number')
      .min(0, 'Available seats cannot be negative'),
  }),
};

export const updateEventSchema = {
  params: eventIdParamSchema.params,
  body: createEventSchema.body
    .partial()
    .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided to update'),
};

export const addSeatsSchema = {
  params: eventIdParamSchema.params,
  body: z.object({
    seats: z
      .number({ required_error: 'Seats count is required', invalid_type_error: 'Seats must be a whole number' })
      .int('Seats must be a whole number')
      .min(1, 'Seats to add must be at least 1'),
  }),
};

export const searchEventsSchema = {
  query: z
    .object({
      name: z.string().trim().optional(),
      venue: z.string().trim().optional(),
      category: z.string().trim().optional(),
      startDate: z.string().trim().optional(),
      endDate: z.string().trim().optional(),
      minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
      maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
      includePast: z.enum(['true', 'false']).optional(),
    })
    .refine(
      (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
      { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] }
    ),
};
