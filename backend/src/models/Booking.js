import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
    },
    tickets: {
      type: Number,
      required: [true, 'Tickets quantity is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Tickets must be a positive whole number',
      },
    },
    unitPriceAtBooking: {
      type: Number,
      required: [true, 'Unit price at booking is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Unit price (paise) must be a positive integer',
      },
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Total price (paise) must be a positive integer',
      },
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ userId: 1, bookedAt: -1 });
bookingSchema.index({ eventId: 1, status: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
