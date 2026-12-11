import { z } from 'zod';
import mongoose from 'mongoose';

const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid ID format');

export const bookEventSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    tickets: z
      .number({ required_error: 'Ticket quantity is required', invalid_type_error: 'Tickets must be a whole number' })
      .int('Tickets must be a whole number')
      .min(1, 'Tickets must be at least 1'),
  }),
};

export const bookingIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};
