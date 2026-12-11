import { describe, expect, it } from 'vitest';
import { escapeRegex } from '../../src/utils/currency.js';
import { AppError } from '../../src/utils/AppError.js';
import { bookEventSchema } from '../../src/validators/booking.validator.js';
import { createEventSchema } from '../../src/validators/event.validator.js';

describe('Validators & Utility Unit Tests', () => {
  it('escapes regex metacharacters safely', () => {
    expect(escapeRegex('Rock (Live) + [VIP]?')).toBe('Rock \\(Live\\) \\+ \\[VIP\\]\\?');
  });

  it('constructs AppError with statusCode and operational flag', () => {
    const err = new AppError('Conflict', 409, [{ field: 'email', message: 'Duplicate' }]);
    expect(err.statusCode).toBe(409);
    expect(err.isOperational).toBe(true);
    expect(err.errors).toHaveLength(1);
  });

  it('validates booking ticket quantity strictly as positive integer', () => {
    const validId = '65f000000000000000001234';
    expect(bookEventSchema.params.safeParse({ id: validId }).success).toBe(true);
    expect(bookEventSchema.params.safeParse({ id: 'bad-id' }).success).toBe(false);

    expect(bookEventSchema.body.safeParse({ tickets: 3 }).success).toBe(true);
    expect(bookEventSchema.body.safeParse({ tickets: 0 }).success).toBe(false);
    expect(bookEventSchema.body.safeParse({ tickets: -1 }).success).toBe(false);
    expect(bookEventSchema.body.safeParse({ tickets: 2.5 }).success).toBe(false);
  });

  it('normalizes eventCode to uppercase in createEventSchema', () => {
    const parsed = createEventSchema.body.safeParse({
      eventCode: 'evt-99',
      name: 'Test Event',
      venue: 'Pune',
      category: 'Technology',
      dateTime: new Date(Date.now() + 86400000).toISOString(),
      ticketPrice: 250,
      seatsAvailable: 50,
    });

    expect(parsed.success).toBe(true);
    expect(parsed.data.eventCode).toBe('EVT-99');
  });
});
